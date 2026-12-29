# IPO Information Management System

A local Java project for tracking fictional IPOs. A company can close applications several days before its shares list. This calendar keeps those days separate from both the open and listed stages.

## Run on Windows, macOS or Linux

Download the Portfolio repository, extract it and open a terminal in IPO-Tracker. Use a JDK 17 or newer. Tested with OpenJDK 21.

```sh
javac Listing.java Tracker.java ListingTest.java
java ListingTest
java Tracker
```

Open [the local dashboard](http://127.0.0.1:8080) in your browser. Use the numeric address exactly as shown. Stop the server with Ctrl+C.

## Try it

1. Filter by Closed. On the first run, Orchid Grid has closed applications and is waiting to list.
2. Add a company with a price band of ₹120–₹128 and a lot of 110 shares. The upper price gives a lot cost of ₹14,080.
3. Try the same name in lowercase. The server rejects the duplicate.
4. Edit the lot size, restart the server and check the saved value. Delete the example when done.

## Trace a change

- In [app.js](web/app.js), the form sends URL-encoded fields to the Java HTTP server. Search and filters run in the browser.
- [Tracker.java](Tracker.java) handles GET and POST at `/api/ipos`, plus PUT and DELETE at `/api/ipos/{id}`. GET returns JSON. Writes from the local page save a new copy of the table before updating memory.
- [Listing.java](Listing.java) checks dates and prices. The closing day counts as open. The status changes to listed on the listing date. Refresh the page to recalculate using the current date in India.
- [ListingTest.java](ListingTest.java) checks dates across a year boundary and rejects listing on closing day.

## Scope

Independent learning project built with AI assistance. The single-user demo uses fictional data, whole-rupee prices and one issue per company. It has no login, live prices or trading features. Keep it on your own computer. Each write rewrites a small tab-separated file, so this design suits a small local dataset. To reset the demo, stop the server and move listings.tsv to a backup location before restarting.
