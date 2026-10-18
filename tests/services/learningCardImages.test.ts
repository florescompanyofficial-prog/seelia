import { describe, expect, it, jest } from '@jest/globals';

jest.mock('expo-file-system', () => {
  const mockFiles = new Set<string>();

  class Directory {
    uri: string;

    constructor(parent: { uri: string }, name: string) {
      this.uri = `${parent.uri}/${name}`;
    }

    create() {}
  }

  class File {
    uri: string;

    constructor(path: string | Directory, name?: string) {
      this.uri = typeof path === 'string' ? path : `${path.uri}/${name}`;
    }

    get exists() {
      return mockFiles.has(this.uri);
    }

    copy(destination: File) {
      mockFiles.add(destination.uri);
    }

    delete() {
      mockFiles.delete(this.uri);
    }
  }

  return { Directory, File, Paths: { document: { uri: 'file:///documents' } }, mockFiles };
});

import {
  deleteLearningCardImage,
  isLocalLearningCardImageAvailable,
  storeLearningCardImage,
} from '@/services/learningCardImages';

const { mockFiles } = jest.requireMock<{ mockFiles: Set<string> }>('expo-file-system');

describe('learning card image storage', () => {
  it('copies a selected photo into app-private documents with a safe extension', () => {
    const uri = storeLearningCardImage('file:///picker/selected.png', '00000000-0000-4000-8000-000000000001', 'image/png');

    expect(uri).toBe('file:///documents/learning-card-images/00000000-0000-4000-8000-000000000001.png');
    expect(mockFiles.has(uri)).toBe(true);
  });

  it('deletes only images saved inside the Seelia-managed photo directory', () => {
    const uri = storeLearningCardImage('file:///picker/selected.jpg', '00000000-0000-4000-8000-000000000002', 'image/jpeg');
    const traversalUri = 'file:///documents/learning-card-images/../important.jpg';
    mockFiles.add(traversalUri);

    deleteLearningCardImage('file:///other-app/important.jpg');
    deleteLearningCardImage(traversalUri);
    expect(mockFiles.has(uri)).toBe(true);
    expect(mockFiles.has(traversalUri)).toBe(true);

    deleteLearningCardImage(uri);
    expect(mockFiles.has(uri)).toBe(false);
  });

  it('checks local image availability without accepting remote image URLs', () => {
    const uri = storeLearningCardImage('file:///picker/selected.jpg', '00000000-0000-4000-8000-000000000004', 'image/jpeg');

    expect(isLocalLearningCardImageAvailable(uri)).toBe(true);
    expect(isLocalLearningCardImageAvailable('file:///documents/missing.jpg')).toBe(false);
    expect(isLocalLearningCardImageAvailable('https://example.com/photo.jpg')).toBe(false);
  });

  it('rejects empty source URIs and non-UUID photo identifiers', () => {
    expect(() => storeLearningCardImage('', '00000000-0000-4000-8000-000000000003')).toThrow(
      'Choose a photo before saving',
    );
    expect(() => storeLearningCardImage('file:///picker/photo.jpg', '..')).toThrow(
      'photo file ID is invalid',
    );
  });
});
