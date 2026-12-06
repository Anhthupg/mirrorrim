// Worker side of ticker.js: a plain interval. A worker's timer is not slowed down like the page's when the window
// is covered or in the background, so the screen recording keeps its frame rate.
let id = 0;
onmessage = (e) => {
  clearInterval(id);
  if (e.data > 0) id = setInterval(() => postMessage(0), e.data);
};
