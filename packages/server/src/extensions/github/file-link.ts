// Where GitHub shows a file as it is in a commit; a picture as itself.

const PICTURE = /\.(png|jpe?g|gif|webp|svg)$/i;

export const fileLink = (repository: string, commit: string, path: string) =>
  `https://github.com/${repository}/blob/${commit}/${path}${PICTURE.test(path) ? "?raw=true" : ""}`;
