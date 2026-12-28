// Match the exact script so edits never play a stale line. START, beat and end are seconds into the file, measured: the first word, the second
// half, and the last word. The loudspeaker, the switch and the echo are already in the recording.
export const START = .1;
export const sample = 'Your arrival was considerably earlier than anticipated.|Your luggage is still upstairs.';
export const recordings = new Map([
  ["The elevator is out of order.|You may have noticed.", { file: "./announcements/1.mp3", beat: 2.845, end: 3.92 }],
  ["This platform was installed upside down.|Kevin has been told.", { file: "./announcements/2.mp3", beat: 3.494, end: 4.83 }],
  ["Please do not run into the advertising.|It was very expensive.", { file: "./announcements/3.mp3", beat: 2.631, end: 4.02 }],
  ["The vending machine has eaten a passenger.|He is fine. He is square.", { file: "./announcements/4.mp3", beat: 3.26, end: 5.29 }],
  ["The escalator has been replaced by chewing gum.|You are welcome.", { file: "./announcements/5.mp3", beat: 3.729, end: 4.57 }],
  ["There are no goats on this line.|Please ignore the goat.", { file: "./announcements/6.mp3", beat: 2.521, end: 4.15 }],
  ["The station master is on a break.|She has been since March.", { file: "./announcements/7.mp3", beat: 2.421, end: 3.85 }],
  ["Our new greeter is very friendly.|Stand well back.", { file: "./announcements/8.mp3", beat: 2.711, end: 3.77 }],
  ["Tickets will be checked at this stop.|He can not read. Do not tell him.", { file: "./announcements/9.mp3", beat: 3.095, end: 5.47 }],
  ["Rush hour has begun.|All five of you, please stand clear.", { file: "./announcements/10.mp3", beat: 1.882, end: 4.6 }],
  ["The heating has been fixed.|That is all we can say about the heating.", { file: "./announcements/11.mp3", beat: 2.761, end: 4.7 }],
  ["Your fall is important to us.|Please stay on the line.", { file: "./announcements/12.mp3", beat: 2.586, end: 4.16 }],
  ["Chewing gum costs this city millions.|So now we use it.", { file: "./announcements/13.mp3", beat: 2.865, end: 4.0 }],
  ["This is an airport now.|We do not want to talk about it.", { file: "./announcements/14.mp3", beat: 2.486, end: 4.11 }],
  ["Your connection is around the corner.|At speed.", { file: "./announcements/15.mp3", beat: 3.075, end: 3.85 }],
  [sample, { file: "./announcements/luggage.mp3", beat: 4.132, end: 5.92 }],
]);
