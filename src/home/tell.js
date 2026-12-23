// Moments the page announces, for whoever wants to answer them (sound.js does). Nobody listening is fine.
export const tell = (name, detail = {}) => document.dispatchEvent(new CustomEvent(`lw:${name}`, { detail }));
