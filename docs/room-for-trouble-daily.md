# Daily Express

Open the cream ticket on the title screen. The local calendar chooses three stops. Everyone with the same date sees the same lineup. Finish them in any order. A ride begun before midnight counts for that day. A new ticket appears at local midnight.

- Tap a stamped stop to race your best time today. The total adds your fastest time for each stop. A slow attempt cannot make it worse.
- Normal stars and records count. Play returns to the campaign stop you left. To leave the Express early, pause and choose **Title screen**. Finished stops stay stamped.
- Earn a ticket when all three stops are stamped. A replay can improve your time. Each date awards at most one ticket. Skipped days cost nothing.
- Collect one ticket for **Platform mint**, three for **Electric pink** and seven for **Orbit ice**. Pick a color under **Your gear** for a tool or an outfit. Door colors stay the same.
- Tap the train on the title screen three times to check its punctuality.

## What to watch in a playtest

Give someone the phone without explaining the ticket. Watch whether they spot it, understand the punches and can tell where to find their paint. After they earn a color, see whether they choose to try a faster run, experiment in free roam or leave. Ask what they expect to find tomorrow. A return visit is stronger evidence than an answer to that question.

The feature uses the existing local save and its backup. It stores the last seven played dates of split times and the dates of completed tickets. No account, tracking or reminders. Run `node test/pass.test.mjs` for scoring and save recovery, and `node test/passpage.mjs` for the touchscreen menu and reward flow.
