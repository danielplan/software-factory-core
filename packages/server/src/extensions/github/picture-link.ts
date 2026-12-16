// Where a card's page shows a picture of the project from: the file on the
// repository's default branch (GitHub's own HEAD), as a raw picture. It shows
// once the file is on that branch.

export const pictureLinkOf = (repository: string) => (path: string) =>
  `https://github.com/${repository}/blob/HEAD/${path}?raw=true`;
