export interface Book {
  id: string;
  title: string;
  author: string;
  fileName: string;
  relativePath: string;
  coverUrl: string;
  sizeBytes: number;
  spineColor: string;
}

export interface Bookmark {
  id: string;
  bookId: string;
  page: number;
  note: string;
  createdAt: number;
}

export interface ReadingProgress {
  bookId: string;
  lastPage: number;
  totalPages: number;
  updatedAt: number;
}

export interface GitHubConfig {
  mode: 'local' | 'github';
  owner: string;
  repo: string;
  branch: string;
  basePath: string;
}

export type ReaderTheme = 'paper' | 'sepia' | 'night';
