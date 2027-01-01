// The game captures the mouse to look around. In a test, a real capture would also
// grab the pointer of the person using this computer. This pretends inside the page.
(() => {
  let holder = null;
  const changed = () => setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')));
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => holder });
  Element.prototype.requestPointerLock = function () {
    holder = this;
    changed();
    return Promise.resolve();
  };
  Document.prototype.exitPointerLock = function () {
    holder = null;
    changed();
  };
})();
