# ElderGuard — Camera-based fall detection for older adults

## Abstract
ElderGuard explores whether a camera can flag a sudden transition from upright to horizontal and give the person a chance to cancel a false alarm. A pretrained model estimates body landmarks. A deterministic motion rule identifies candidate events. No custom fall classifier was trained.

## Architecture and implementation
- index.html and style.css provide the dashboard. app.mjs controls video, local inference, drawing, spoken prompts, check-ins and incident reporting.
- detect.mjs measures shoulder and hip midpoints. The horizontal distance is scaled by frame aspect ratio. The tilt is the angle of the torso from vertical. Missing landmarks, visibility at or below 0.5, very small torsos and frame gaps over 700 ms interrupt tracking.
- An upright sample below 35 degrees must occur within the last 1.5 seconds. The torso centre must drop by more than both 14% of frame height and 80% of the previous torso length. Tilt must reach at least 60 degrees and stay there for 0.9 seconds. These thresholds are experimental.
- Once triggered, a ten-second check-in allows cancellation or immediate help. No response creates an open incident. Manual SOS bypasses detection. Acknowledgement records a local action and does not confirm assistance.
- server.py serves static assets and provides GET /events and POST /events for local event creation and acknowledgement. SQLite records ID, UTC time, type, source, status and delivery. Optional SMTP runs separately from the local logging step.

## Verification
Run node test.mjs with Node 18+ for seven synthetic assertions covering sustained transition, static horizontal posture, recovery, missing landmarks, insufficient descent, upright descent and empty input. Node is optional for normal use.
Browser smoke tests in Chromium verified a full-body MediaPipe test image encoded as video (upright at approximately 2 degrees), simulation cancellation, timed alert creation, acknowledgement, manual SOS and a simulated camera stream. Email delivery and physical webcam operation remain unverified.

## Evaluation plan
Use consented, labelled recordings with separate participants for tuning and testing. Include ordinary sitting, yoga, bed transfers, occlusions and different camera angles. Match each alert to at most one annotated fall within a predeclared time window. Record missed falls, false alerts per hour of ordinary activity, precision, recall and time to check-in. Report unavailable tracking time separately. No real-world accuracy estimate is available.

## Limitations and next steps
Rapid intentional lying down may trigger a false alarm. Falls toward the camera, slow collapses, falls outside the frame and occluded hips can be missed. There is no floor calibration, multiple-person tracking, wearable integration, GPS, SMS, WhatsApp or remote caregiver login. Future work should evaluate sensor fusion, authenticated remote acknowledgement, failure monitoring and reliable delivery before considering field use.

## Third-party resources
Google MediaPipe Tasks Vision 0.10.14 (vision_bundle.mjs and wasm files) from https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/
Pose Landmarker Lite from https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task
Apache 2.0 license text in vendor/LICENSE.txt. Test image from https://storage.googleapis.com/mediapipe-assets/pose.jpg is excluded from distribution.
