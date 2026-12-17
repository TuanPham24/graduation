// Plays a SoundCloud track in the background via SoundCloud's own official
// embed (Widget API). Audio only, so it never pops a video up full screen.
(function () {
  "use strict";

  let apiPromise = null;
  function loadApi() {
    if (window.SC && window.SC.Widget) return Promise.resolve(window.SC);
    if (apiPromise) return apiPromise;
    apiPromise = new Promise((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = "https://w.soundcloud.com/player/api.js";
      tag.onload = () => resolve(window.SC);
      tag.onerror = () => reject(new Error("SoundCloud API failed to load"));
      document.head.appendChild(tag);
    });
    return apiPromise;
  }

  window.createSoundCloudMusic = function (trackUrl) {
    const wrap = document.createElement("div");
    wrap.className = "yt-music-wrap";
    const frame = document.createElement("iframe");
    frame.title = "Nhạc nền";
    frame.allow = "autoplay; encrypted-media";
    frame.src =
      "https://w.soundcloud.com/player/?url=" + encodeURIComponent(trackUrl) +
      "&auto_play=false&hide_related=true&show_comments=false&show_user=false&show_reposts=false&visual=false";
    wrap.appendChild(frame);
    document.body.appendChild(wrap);

    let widget = null;
    const readyPromise = loadApi().then(
      (SC) =>
        new Promise((resolve, reject) => {
          widget = SC.Widget(frame);
          const timer = setTimeout(() => reject(new Error("SoundCloud widget not ready")), 8000);
          widget.bind(SC.Widget.Events.READY, () => {
            clearTimeout(timer);
            // loop the track
            widget.bind(SC.Widget.Events.FINISH, () => { widget.seekTo(0); widget.play(); });
            resolve();
          });
        })
    );
    readyPromise.catch(() => {}); // reported through play()

    return {
      // Resolves once audio is really playing; rejects if it doesn't start within a few seconds.
      play() {
        return readyPromise.then(
          () =>
            new Promise((resolve, reject) => {
              const SC = window.SC;
              const timer = setTimeout(() => {
                widget.unbind(SC.Widget.Events.PLAY);
                reject(new Error("SoundCloud did not start"));
              }, 6000);
              widget.bind(SC.Widget.Events.PLAY, () => {
                clearTimeout(timer);
                widget.unbind(SC.Widget.Events.PLAY);
                resolve();
              });
              widget.play();
            })
        );
      },
      pause() {
        if (widget) widget.pause();
      },
    };
  };
})();
