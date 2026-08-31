import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Image as ImageIcon,
  Upload,
  Link as LinkIcon,
  Sparkles,
  Search,
  Check,
  Eye,
  AlertCircle,
  Globe,
  Loader2,
} from 'lucide-react';
import { PRESET_DESTINATION_PHOTOS, PresetPhoto } from '../data/presetPhotos';
import { compressImageFile } from '../utils/imageCompressor';
import { searchAttractionPhotos, PhotoSearchResult } from '../services/attractionPhotoService';

interface PhotoPickerModalProps {
  isOpen: boolean;
  currentPhotoUrl: string;
  destinationName?: string;
  countryFlag?: string;
  onClose: () => void;
  onSelectPhoto: (newUrl: string) => void;
}

export const PhotoPickerModal: React.FC<PhotoPickerModalProps> = ({
  isOpen,
  currentPhotoUrl,
  destinationName = 'DESTINO',
  countryFlag = '✈️',
  onClose,
  onSelectPhoto,
}) => {
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<'google' | 'gallery' | 'url' | 'upload'>('google');
  const [selectedUrl, setSelectedUrl] = useState<string>(currentPhotoUrl);
  const [customUrlInput, setCustomUrlInput] = useState<string>(
    currentPhotoUrl.startsWith('data:') ? '' : currentPhotoUrl
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState<boolean>(false);

  // Google / Web search state
  const [webSearchQuery, setWebSearchQuery] = useState<string>(destinationName || '');
  const [webResults, setWebResults] = useState<PhotoSearchResult[]>([]);
  const [isSearchingWeb, setIsSearchingWeb] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync state whenever modal opens or props change
  useEffect(() => {
    if (isOpen) {
      if (currentPhotoUrl) {
        setSelectedUrl(currentPhotoUrl);
        setCustomUrlInput(currentPhotoUrl.startsWith('data:') ? '' : currentPhotoUrl);
      }
      setUploadError(null);
    }
  }, [isOpen, currentPhotoUrl]);

  // Auto-search web on open if destinationName is present
  useEffect(() => {
    if (isOpen && destinationName && destinationName !== 'DESTINO') {
      setWebSearchQuery(destinationName);
      performWebSearch(destinationName, false);
    }
  }, [isOpen, destinationName]);

  const performWebSearch = async (term: string, forceSelectFirst = false) => {
    if (!term || term.trim().length < 2) return;
    setIsSearchingWeb(true);
    try {
      const results = await searchAttractionPhotos(term);
      setWebResults(results);
      if (results.length > 0) {
        if (
          forceSelectFirst ||
          !selectedUrl ||
          selectedUrl.includes('unsplash.com/photo-1488646953014') ||
          selectedUrl.includes('unsplash.com/photo-1583422409516')
        ) {
          setSelectedUrl(results[0].url);
        }
      }
    } catch (e) {
      console.error('Error during web search:', e);
    } finally {
      setIsSearchingWeb(false);
    }
  };

  // Filter preset photos
  const filteredPhotos = PRESET_DESTINATION_PHOTOS.filter((photo) => {
    const matchesCategory = selectedCategory === 'all' || photo.category === selectedCategory;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return matchesCategory;
    const matchesSearch =
      photo.title.toLowerCase().includes(q) ||
      photo.location.toLowerCase().includes(q) ||
      photo.tags.some((t) => t.toLowerCase().includes(q));
    return matchesCategory && matchesSearch;
  });

  // Handle local file upload with automated compression for Firestore sync
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Por favor selecciona un archivo de imagen válido (JPG, PNG, WEBP).');
      return;
    }

    setUploadError(null);
    setIsCompressing(true);

    try {
      // Compress and resize to max 1280x850 @ 0.78 quality (~80-150KB)
      // This fits easily into Firestore documents and synchronizes in real-time across devices
      const optimizedDataUrl = await compressImageFile(file, 1280, 850, 0.78);
      setSelectedUrl(optimizedDataUrl);
    } catch {
      setUploadError('Error al procesar y optimizar la imagen.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleApply = () => {
    if (selectedUrl) {
      onSelectPhoto(selectedUrl);
      onClose();
    }
  };

  const categories = [
    { id: 'all', label: 'Todas' },
    { id: 'ciudades_europa', label: 'Europa' },
    { id: 'ciudades_mundo', label: 'América & Mundo' },
    { id: 'monumentos', label: 'Monumentos' },
    { id: 'playas_islas', label: 'Playas & Costas' },
    { id: 'paisajes_montana', label: 'Montaña & Naturaleza' },
    { id: 'arquitectura_hotel', label: 'Hoteles & Cruceros' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="glass bg-[#0a0f1d]/95 border border-white/15 rounded-3xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl relative my-auto max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white font-display">
                Elegir Foto para {destinationName}
              </h3>
              <p className="text-xs text-slate-400">
                Búsqueda automática en Google, galería curada o sube una imagen.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 text-slate-400 hover:text-white hover:bg-white/20 transition-all"
            title="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center gap-1.5 p-1 bg-black/40 border border-white/10 rounded-2xl mb-4 shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('google')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
              activeTab === 'google'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 border border-blue-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Buscar en Google</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
              activeTab === 'gallery'
                ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30 border border-amber-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Galería</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
              activeTab === 'upload'
                ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30 border border-amber-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Subir</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('url')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
              activeTab === 'url'
                ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30 border border-amber-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <LinkIcon className="w-3.5 h-3.5" />
            <span>Enlace / URL</span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-4 min-h-0">
          {/* TAB 0: GOOGLE SEARCH */}
          {activeTab === 'google' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-blue-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={webSearchQuery}
                    onChange={(e) => setWebSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        performWebSearch(webSearchQuery, true);
                      }
                    }}
                    placeholder="Escribe el nombre del monumento o lugar (ej: Sagrada Familia, Coliseo, Fontana di Trevi...)"
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => performWebSearch(webSearchQuery, true)}
                  disabled={isSearchingWeb}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-600/20 flex items-center gap-1.5 shrink-0"
                >
                  {isSearchingWeb ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  <span>Buscar</span>
                </button>
              </div>

              {isSearchingWeb && (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
                  <span>Buscando fotos automáticas en Google y la web...</span>
                </div>
              )}

              {!isSearchingWeb && webResults.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono-code text-slate-400">
                    <span>Resultados encontrados: {webResults.length}</span>
                    <span className="text-blue-400 font-bold">Haz clic o doble-clic para aplicar</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                    {webResults.map((photo, idx) => {
                      const isSelected = selectedUrl === photo.url;
                      return (
                        <div
                          key={`${photo.url}-${idx}`}
                          onClick={() => setSelectedUrl(photo.url)}
                          onDoubleClick={() => {
                            setSelectedUrl(photo.url);
                            onSelectPhoto(photo.url);
                            onClose();
                          }}
                          className={`group relative rounded-2xl overflow-hidden cursor-pointer border-2 transition-all aspect-[4/3] bg-black/40 ${
                            isSelected
                              ? 'border-blue-400 ring-4 ring-blue-400/20 scale-[0.98]'
                              : 'border-white/10 hover:border-white/30 hover:scale-[1.02]'
                          }`}
                        >
                          <img
                            src={photo.url}
                            alt={photo.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-2 text-left">
                            <span className="text-[11px] font-bold text-white leading-tight line-clamp-1">
                              {photo.title}
                            </span>
                            <div className="flex items-center justify-between mt-0.5">
                              <span className="text-[9px] font-mono-code text-slate-300">
                                {idx === 0 ? '⭐ Google 1º' : photo.source}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedUrl(photo.url);
                                  onSelectPhoto(photo.url);
                                  onClose();
                                }}
                                className="px-2 py-0.5 rounded-lg bg-blue-600/80 hover:bg-blue-600 text-white text-[9px] font-bold tracking-wide opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                Usar
                              </button>
                            </div>
                          </div>

                          {isSelected && (
                            <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-blue-500 text-white text-[10px] font-bold flex items-center gap-1 shadow-lg border border-white/50">
                              <Check className="w-3 h-3 stroke-[3]" />
                              <span>Elegida</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {!isSearchingWeb && webResults.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-400">
                  Escribe el nombre de la atracción o lugar y presiona Buscar para obtener fotos directamente de la web.
                </div>
              )}
            </div>
          )}

          {/* TAB 1: CURATED GALLERY */}
          {activeTab === 'gallery' && (
            <div className="space-y-3">
              {/* Search & Categories */}
              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar ciudad, país o monumento (ej: Roma, Madrid, Playa, París, Oporto...)"
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs"
                    >
                      ×
                    </button>
                  )}
                </div>

                {/* Category Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-3 py-1 rounded-xl text-[11px] font-medium whitespace-nowrap transition-all ${
                        selectedCategory === cat.id
                          ? 'bg-white/20 text-white border border-white/30'
                          : 'bg-white/5 text-slate-400 hover:text-slate-200 border border-white/5'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Photo Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                {filteredPhotos.map((photo) => {
                  const isSelected = selectedUrl === photo.url;
                  return (
                    <div
                      key={photo.id}
                      onClick={() => setSelectedUrl(photo.url)}
                      className={`group relative rounded-2xl overflow-hidden cursor-pointer border-2 transition-all aspect-[4/3] bg-black/40 ${
                        isSelected
                          ? 'border-amber-400 ring-4 ring-amber-400/20 scale-[0.98]'
                          : 'border-white/10 hover:border-white/30 hover:scale-[1.02]'
                      }`}
                    >
                      <img
                        src={photo.thumbUrl}
                        alt={photo.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-2 text-left">
                        <span className="text-[11px] font-bold text-white leading-tight line-clamp-1">
                          {photo.title}
                        </span>
                        <span className="text-[9px] font-mono-code text-slate-300">
                          {photo.location}
                        </span>
                      </div>

                      {isSelected && (
                        <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-lg border border-white/50">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {filteredPhotos.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-400">
                  No se encontraron fotos para "{searchQuery}". Prueba con otro término o pega un enlace personalizado.
                </div>
              )}
            </div>
          )}

          {/* TAB 2: UPLOAD FILE */}
          {activeTab === 'upload' && (
            <div className="space-y-4">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/png, image/jpeg, image/webp, image/gif"
                className="hidden"
              />

              <div
                onClick={() => !isCompressing && fileInputRef.current?.click()}
                className={`border-2 border-dashed border-white/20 hover:border-amber-400/60 bg-white/5 hover:bg-white/10 rounded-3xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 group ${
                  isCompressing ? 'opacity-70 pointer-events-none' : ''
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-300 flex items-center justify-center group-hover:scale-110 transition-transform">
                  {isCompressing ? (
                    <div className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Upload className="w-7 h-7" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-white">
                    {isCompressing ? 'Optimizando foto para sincronización...' : 'Haz clic o arrastra una foto aquí'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {isCompressing
                      ? 'Redimensionando y preparando para sincronizar entre el celular y la web...'
                      : 'Soporta fotos de tu cámara (JPG, PNG, WEBP). Se optimizarán para sincronizar en tiempo real.'}
                  </p>
                </div>
                {!isCompressing && (
                  <span className="px-4 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold shadow-md shadow-amber-600/20">
                    Examinar archivos
                  </span>
                )}
              </div>

              {uploadError && (
                <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CUSTOM URL */}
          {activeTab === 'url' && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-mono-code text-slate-300 block mb-1.5 font-bold">
                  Enlace Directo de la Imagen (URL)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={customUrlInput}
                    onChange={(e) => {
                      setCustomUrlInput(e.target.value);
                      if (e.target.value.startsWith('http')) {
                        setSelectedUrl(e.target.value);
                      }
                    }}
                    placeholder="https://images.unsplash.com/... o enlace directo JPG/PNG"
                    className="flex-1 bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (customUrlInput.trim()) {
                        setSelectedUrl(customUrlInput.trim());
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15"
                  >
                    Probar
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Puedes usar enlaces de Unsplash, Pexels, Wikimedia Commons o cualquier servidor de imágenes web.
                </p>
              </div>
            </div>
          )}

          {/* Live Preview Box */}
          {selectedUrl && (
            <div className="bg-white/5 p-3 rounded-2xl border border-white/10 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono-code text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-amber-400" />
                  <span>Vista Previa Seleccionada</span>
                </span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <Check className="w-3 h-3" /> Foto Lista
                </span>
              </div>

              <div className="relative h-32 rounded-xl overflow-hidden border border-white/15 shadow-inner">
                <img
                  src={selectedUrl}
                  alt="Vista previa"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  onError={() => setUploadError('No se pudo cargar la imagen desde la URL especificada.')}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent flex flex-col justify-end p-3">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{countryFlag}</span>
                    <span className="text-sm font-bold text-white font-display uppercase tracking-wide">
                      {destinationName}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono-code text-amber-300">
                    Así se verá en la tarjeta de viaje
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-white/10 mt-4 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white text-xs font-semibold transition-all"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={handleApply}
            disabled={!selectedUrl}
            className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-amber-600/30 flex items-center gap-1.5 transition-all"
          >
            <Check className="w-4 h-4" />
            <span>Aplicar Esta Foto</span>
          </button>
        </div>
      </div>
    </div>
  );
};
