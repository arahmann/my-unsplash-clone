import { useState, useEffect } from 'react';

function App() {
  const [query, setQuery] = useState('nature');
  const [images, setImages] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);

  const fetchImages = async (searchTerm, pageNum = 1, append = false) => {
    if (!searchTerm.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `https://api.unsplash.com/search/photos?query=${encodeURIComponent(searchTerm)}&page=${pageNum}&per_page=15&orientation=landscape`,
        {
          headers: {
            Authorization: `Client-ID ${import.meta.env.VITE_UNSPLASH_ACCESS_KEY}`,
          },
        }
      );

      if (!response.ok) throw new Error('API request failed');

      const data = await response.json();

      setImages((prev) => (append ? [...prev, ...(data.results || [])] : data.results || []));
      setTotalPages(data.total_pages || 1);
    } catch (err) {
      console.error(err);
      setError('Failed to load images. Please check your connection or API key.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    fetchImages(query, 1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchImages(query, 1, false);
  };

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchImages(query, nextPage, true);
  };

  const handleDownload = async (url, filename) => {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename || 'photo.jpg';
      link.click();
      URL.revokeObjectURL(link.href);
    } catch  {
      window.open(url, '_blank'); // fallback
    }
  };

  const openModal = (img) => setSelectedImage(img);
  const closeModal = () => setSelectedImage(null);

  const hasMore = page < totalPages;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-center text-gray-900 mb-12 lg:mb-16 tracking-tight">
          Unsplash Gallery
        </h1>

        <form
          onSubmit={handleSearch}
          className="max-w-4xl mx-auto mb-16 lg:mb-20 flex flex-col sm:flex-row gap-4 sm:gap-6"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search photos..."
            className="flex-1 px-6 py-5 text-lg border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-md transition-all"
            autoFocus
          />
          <button
            type="submit"
            disabled={loading}
            className="px-10 py-5 bg-blue-600 text-white font-bold text-lg rounded-2xl hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-md min-w-[140px]"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>

        {error && (
          <p className="text-center text-red-600 text-lg font-medium mb-12">{error}</p>
        )}

        {/* Skeleton loading */}
        {loading && images.length === 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 sm:gap-8">
            {[...Array(10)].map((_, i) => (
              <div
                key={i}
                className="rounded-2xl overflow-hidden bg-gray-200 animate-pulse h-64"
              />
            ))}
          </div>
        )}

        {images.length > 0 && (
          <div className="space-y-16">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 sm:gap-8 lg:gap-10">
              {images.map((img) => (
                <div
                  key={img.id}
                  className="group relative rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer bg-white"
                  onClick={() => openModal(img)}
                >
                  <img
                    src={img.urls.regular}
                    alt={img.alt_description || 'Unsplash photo'}
                    loading="lazy"
                    className="w-full aspect-4/3 object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-5">
                    <p className="text-white text-sm font-medium mb-3 drop-shadow-md">
                      By {img.user.name}
                    </p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownload(img.urls.full + '&fm=jpg&q=85&w=4000', `${img.id}.jpg`);
                      }}
                      className="self-start px-6 py-3 bg-white text-gray-900 font-medium rounded-lg hover:bg-gray-100 transition-colors shadow-sm"
                    >
                      Download
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {hasMore && (
              <div className="flex justify-center mt-12 lg:mt-16">
                <button
                  onClick={handleLoadMore}
                  disabled={loading}
                  className="px-14 py-6 bg-green-600 text-white font-bold text-xl rounded-2xl hover:bg-green-700 disabled:opacity-50 transition-all shadow-lg hover:shadow-xl min-w-[260px]"
                >
                  {loading ? 'Loading...' : 'Load More'}
                </button>
              </div>
            )}
          </div>
        )}

        {!loading && images.length === 0 && !error && (
          <p className="text-center text-gray-600 text-xl mt-16">
            No images found. Try another search.
          </p>
        )}

        {/* Full image modal */}
        {selectedImage && (
          <div
            className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4"
            onClick={closeModal}
          >
            <div className="relative max-w-5xl w-full max-h-[90vh]">
              <button
                className="absolute top-4 right-4 text-white text-4xl font-bold hover:text-gray-300 transition-colors"
                onClick={closeModal}
              >
                ×
              </button>
              <img
                src={selectedImage.urls.full}
                alt={selectedImage.alt_description || 'Full size photo'}
                className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
              />
              <div className="absolute bottom-4 left-4 right-4 text-white text-center">
                <p className="text-lg font-medium drop-shadow-lg">
                  Photo by{' '}
                  <a
                    href={selectedImage.user.links.html}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-blue-300"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {selectedImage.user.name}
                  </a>{' '}
                  on Unsplash
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;