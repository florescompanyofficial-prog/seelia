import { createContext, useCallback, useContext, useState, type PropsWithChildren } from 'react';

export interface SelectedPhoto {
  uri: string;
  mimeType: string | null;
}

interface SelectedPhotoContextValue {
  selectedPhoto: SelectedPhoto | null;
  setSelectedPhoto: (photo: SelectedPhoto) => void;
  clearSelectedPhoto: () => void;
}

const SelectedPhotoContext = createContext<SelectedPhotoContextValue | null>(null);

export function SelectedPhotoProvider({ children }: PropsWithChildren) {
  const [selectedPhoto, setPhoto] = useState<SelectedPhoto | null>(null);
  const setSelectedPhoto = useCallback((photo: SelectedPhoto) => setPhoto(photo), []);
  const clearSelectedPhoto = useCallback(() => setPhoto(null), []);

  return (
    <SelectedPhotoContext.Provider value={{ selectedPhoto, setSelectedPhoto, clearSelectedPhoto }}>
      {children}
    </SelectedPhotoContext.Provider>
  );
}

export function useSelectedPhoto(): SelectedPhotoContextValue {
  const value = useContext(SelectedPhotoContext);
  if (!value) throw new Error('useSelectedPhoto must be used inside SelectedPhotoProvider.');
  return value;
}
