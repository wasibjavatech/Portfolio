const section = document.querySelector('section');
const dialog = document.querySelector('dialog');
const form = document.querySelector('form');
const search = document.querySelector('#search');
const message = document.querySelector('#message');
const nav = document.querySelector('nav');
const money = new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', maximumFractionDigits: 0});
let listings = [];
let filter = 'All';
let editing = null;

function dateLabel(value) {
  return new Date(value + 'T00:00:00').toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
}

function card(item) {
  const node = document.querySelector('template').content.firstElementChild.cloneNode(true);
  node.querySelector('h2').textContent = item.company;
  const badge = node.querySelector('b');
  badge.textContent = item.status;
  badge.className = item.status;
  const rows = [
    ['Price band', money.format(item.low) + ' – ' + money.format(item.high)],
    ['Lot cost (' + item.lot + ' shares)', money.format(item.high * item.lot)],
    ['Applications', dateLabel(item.opens) + ' – ' + dateLabel(item.closes)],
    ['Listing date', dateLabel(item.lists)]
  ];
  for (const [label, value] of rows) {
    const key = document.createElement('dt');
    const data = document.createElement('dd');
    key.textContent = label;
    data.textContent = value;
    node.querySelector('dl').append(key, data);
  }
  node.querySelector('button').onclick = () => openForm(item);
  node.querySelector('.remove').onclick = async () => {
    if (!confirm('Delete ' + item.company + '?')) return;
    try {
      await change('DELETE', item.id);
      await refresh();
    } catch (error) {
      message.textContent = error.message;
    }
  };
  return node;
}

function render() {
  const query = search.value.trim().toLowerCase();
  const visible = listings.filter(item =>
    (filter === 'All' || filter === item.status) && item.company.toLowerCase().includes(query));
  for (const button of nav.children) {
    button.setAttribute('aria-pressed', button.textContent === filter);
  }
  message.textContent = visible.length ? '' : 'No listings found. Clear the filters or add an IPO.';
  section.replaceChildren(...visible.map(card));
}

async function refresh() {
  try {
    const response = await fetch('/api/ipos');
    if (!response.ok) throw new Error('Could not load listings.');
    listings = await response.json();
    render();
  } catch (error) {
    message.textContent = error.message + ' Check the Java server and reload.';
  }
}

async function change(method, id, body) {
  const response = await fetch(id ? '/api/ipos/' + id : '/api/ipos', {method, body});
  if (!response.ok) throw new Error(await response.text());
}

function openForm(item) {
  form.reset();
  editing = item?.id;
  form.querySelector('h2').textContent = item ? 'Edit IPO' : 'Add IPO';
  form.querySelector('p').textContent = '';
  if (item) {
    for (const field of form.querySelectorAll('input')) field.value = item[field.name];
  }
  dialog.showModal();
}

form.onsubmit = async event => {
  event.preventDefault();
  const submit = event.submitter;
  submit.disabled = true;
  try {
    await change(editing ? 'PUT' : 'POST', editing, new URLSearchParams(new FormData(form)));
    dialog.close();
    search.value = '';
    filter = 'All';
    await refresh();
  } catch (error) {
    form.querySelector('p').textContent = error.message;
  } finally {
    submit.disabled = false;
  }
};

for (const name of ['All', 'Upcoming', 'Open', 'Closed', 'Listed']) {
  const button = document.createElement('button');
  button.textContent = name;
  button.onclick = () => {
    filter = name;
    render();
  };
  nav.append(button);
}
search.oninput = render;
document.querySelector('#add').onclick = () => openForm();
form.querySelector('.plain').onclick = () => dialog.close();
refresh();
