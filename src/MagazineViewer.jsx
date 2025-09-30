import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Download, ZoomIn, ZoomOut } from 'lucide-react';

const MagazineViewer = () => {
  const [pages, setPages] = useState([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [detectedImages, setDetectedImages] = useState([]);
  const [zoom, setZoom] = useState(1);
  const [selectedImage, setSelectedImage] = useState(null);
  const [useAdvancedDetection, setUseAdvancedDetection] = useState(true);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  // Load magazine pages from folder
  const handleFolderUpload = async (e) => {
    const files = Array.from(e.target.files)
      .filter(f => f.type.startsWith('image/'))
      .sort((a, b) => a.name.localeCompare(b.name));
    
    const loadedPages = await Promise.all(
      files.map(file => {
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve({
            url: e.target.result,
            name: file.name
          });
          reader.readAsDataURL(file);
        });
      })
    );
    
    setPages(loadedPages);
    setCurrentPage(0);
  };

  // Detect clickable regions on the current page
  useEffect(() => {
    if (pages.length === 0 || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      
      // Image detection - use advanced edge detection or simple grid
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const regions = useAdvancedDetection 
        ? detectImageRegions(imageData, canvas.width, canvas.height)
        : createAdaptiveGrid(canvas.width, canvas.height);
      setDetectedImages(regions);
    };
    
    img.src = pages[currentPage].url;
  }, [currentPage, pages, useAdvancedDetection]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.key === 'ArrowLeft') prevPage();
      if (e.key === 'ArrowRight') nextPage();
    };
    
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [currentPage, pages.length]);

  // Improved image detection using edge detection and contour analysis
  const detectImageRegions = (imageData, width, height) => {
    const regions = [];
    const data = imageData.data;
    
    // Convert to grayscale and detect edges
    const grayscale = new Uint8Array(width * height);
    const edges = new Uint8Array(width * height);
    
    // Convert to grayscale
    for (let i = 0; i < data.length; i += 4) {
      const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
      grayscale[i / 4] = gray;
    }
    
    // Simple edge detection using Sobel operator
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        
        // Sobel X
        const gx = 
          -1 * grayscale[(y-1) * width + (x-1)] +
           1 * grayscale[(y-1) * width + (x+1)] +
          -2 * grayscale[y * width + (x-1)] +
           2 * grayscale[y * width + (x+1)] +
          -1 * grayscale[(y+1) * width + (x-1)] +
           1 * grayscale[(y+1) * width + (x+1)];
        
        // Sobel Y
        const gy = 
          -1 * grayscale[(y-1) * width + (x-1)] +
          -2 * grayscale[(y-1) * width + x] +
          -1 * grayscale[(y-1) * width + (x+1)] +
           1 * grayscale[(y+1) * width + (x-1)] +
           2 * grayscale[(y+1) * width + x] +
           1 * grayscale[(y+1) * width + (x+1)];
        
        const magnitude = Math.sqrt(gx * gx + gy * gy);
        edges[idx] = magnitude > 50 ? 255 : 0; // Threshold for edge detection
      }
    }
    
    // Find rectangular regions using connected components
    const visited = new Array(width * height).fill(false);
    const minRegionSize = Math.min(width, height) * 0.05; // Minimum 5% of image dimension
    const maxRegionSize = Math.min(width, height) * 0.8;  // Maximum 80% of image dimension
    
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        if (!visited[idx] && edges[idx] > 0) {
          const region = floodFill(edges, visited, x, y, width, height);
          if (region && region.width > minRegionSize && region.height > minRegionSize &&
              region.width < maxRegionSize && region.height < maxRegionSize) {
            
            // Check if region has reasonable aspect ratio (not too thin)
            const aspectRatio = region.width / region.height;
            if (aspectRatio > 0.3 && aspectRatio < 3.0) {
              regions.push({
                x: region.x,
                y: region.y,
                width: region.width,
                height: region.height,
                id: `region-${regions.length}`
              });
            }
          }
        }
      }
    }
    
    // If no regions found, fall back to adaptive grid
    if (regions.length === 0) {
      return createAdaptiveGrid(width, height);
    }
    
    return regions;
  };

  // Flood fill algorithm to find connected edge regions
  const floodFill = (edges, visited, startX, startY, width, height) => {
    const stack = [{x: startX, y: startY}];
    let minX = startX, maxX = startX, minY = startY, maxY = startY;
    let pixelCount = 0;
    
    while (stack.length > 0) {
      const {x, y} = stack.pop();
      const idx = y * width + x;
      
      if (x < 0 || x >= width || y < 0 || y >= height || visited[idx] || edges[idx] === 0) {
        continue;
      }
      
      visited[idx] = true;
      pixelCount++;
      
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      
      // Add neighbors to stack
      stack.push({x: x+1, y}, {x: x-1, y}, {x, y: y+1}, {x, y: y-1});
    }
    
    if (pixelCount < 100) return null; // Too small
    
    return {
      x: minX,
      y: minY,
      width: maxX - minX + 1,
      height: maxY - minY + 1
    };
  };

  // Fallback adaptive grid when edge detection fails
  const createAdaptiveGrid = (width, height) => {
    const regions = [];
    const aspectRatio = width / height;
    
    // Create more intelligent grid based on image dimensions
    let cols, rows;
    if (aspectRatio > 1.5) {
      // Wide image - more columns
      cols = 4;
      rows = 3;
    } else if (aspectRatio < 0.7) {
      // Tall image - more rows
      cols = 3;
      rows = 4;
    } else {
      // Square-ish image
      cols = 3;
      rows = 3;
    }
    
    const cellWidth = width / cols;
    const cellHeight = height / rows;
    
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        regions.push({
          x: j * cellWidth,
          y: i * cellHeight,
          width: cellWidth,
          height: cellHeight,
          id: `grid-${i}-${j}`
        });
      }
    }
    
    return regions;
  };

  // Handle click on page to detect and download image
  const handlePageClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / zoom;
    const y = (e.clientY - rect.top) / zoom;
    
    // Find which region was clicked
    const clicked = detectedImages.find(region => 
      x >= region.x && x <= region.x + region.width &&
      y >= region.y && y <= region.y + region.height
    );
    
    if (clicked) {
      setSelectedImage(clicked);
      extractAndDownloadImage(clicked);
    }
  };

  // Extract and download the selected region
  const extractAndDownloadImage = (region) => {
    const canvas = canvasRef.current;
    const extractCanvas = document.createElement('canvas');
    extractCanvas.width = region.width;
    extractCanvas.height = region.height;
    
    const ctx = extractCanvas.getContext('2d');
    ctx.drawImage(
      canvas,
      region.x, region.y, region.width, region.height,
      0, 0, region.width, region.height
    );
    
    extractCanvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `magazine-image-page${currentPage + 1}-${region.id}.jpg`;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/jpeg', 0.95);
  };

  const nextPage = () => {
    if (currentPage < pages.length - 1) {
      setCurrentPage(currentPage + 1);
      setSelectedImage(null);
    }
  };

  const prevPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
      setSelectedImage(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <h1 className="text-2xl font-bold">Digital Magazine Viewer</h1>
          
          {pages.length === 0 ? (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-lg font-medium transition"
            >
              Load Magazine Folder
            </button>
          ) : (
            <div className="flex items-center gap-4">
              <span className="text-gray-400">
                Page {currentPage + 1} of {pages.length}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setZoom(Math.max(0.5, zoom - 0.1))}
                  className="p-2 bg-gray-700 hover:bg-gray-600 rounded transition"
                  title="Zoom Out"
                >
                  <ZoomOut size={20} />
                </button>
                <button
                  onClick={() => setZoom(Math.min(2, zoom + 0.1))}
                  className="p-2 bg-gray-700 hover:bg-gray-600 rounded transition"
                  title="Zoom In"
                >
                  <ZoomIn size={20} />
                </button>
                <button
                  onClick={() => setUseAdvancedDetection(!useAdvancedDetection)}
                  className={`px-3 py-2 rounded transition text-sm font-medium ${
                    useAdvancedDetection 
                      ? 'bg-green-600 hover:bg-green-700' 
                      : 'bg-gray-600 hover:bg-gray-500'
                  }`}
                  title={useAdvancedDetection ? "Using Advanced Detection" : "Using Simple Grid"}
                >
                  {useAdvancedDetection ? 'Advanced' : 'Simple'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/jpg,image/png"
        onChange={handleFolderUpload}
        className="hidden"
        webkitdirectory=""
        directory=""
      />

      {/* Main Content */}
      {pages.length > 0 ? (
        <div className="flex flex-col items-center justify-center p-8">
          {/* Navigation */}
          <div className="flex items-center gap-4 mb-6">
            <button
              onClick={prevPage}
              disabled={currentPage === 0}
              className="p-3 bg-gray-700 hover:bg-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              <ChevronLeft size={24} />
            </button>
            
            <span className="text-xl font-medium min-w-32 text-center">
              {currentPage + 1} / {pages.length}
            </span>
            
            <button
              onClick={nextPage}
              disabled={currentPage === pages.length - 1}
              className="p-3 bg-gray-700 hover:bg-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              <ChevronRight size={24} />
            </button>
          </div>

          {/* Magazine Page Viewer */}
          <div className="relative bg-gray-800 rounded-lg shadow-2xl overflow-hidden">
            <div 
              className="relative cursor-crosshair overflow-auto max-h-[70vh]"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
            >
              <img
                src={pages[currentPage].url}
                alt={`Page ${currentPage + 1}`}
                className="max-w-full h-auto"
                onClick={handlePageClick}
              />
              
              {/* Overlay detected regions */}
              <svg
                className="absolute top-0 left-0 w-full h-full pointer-events-none"
                style={{ opacity: 0.4 }}
              >
                {detectedImages.map((region, index) => (
                  <g key={region.id}>
                    <rect
                      x={region.x}
                      y={region.y}
                      width={region.width}
                      height={region.height}
                      fill={selectedImage?.id === region.id ? 'rgba(0, 255, 0, 0.3)' : 'rgba(0, 255, 255, 0.2)'}
                      stroke={selectedImage?.id === region.id ? 'lime' : 'cyan'}
                      strokeWidth="2"
                      strokeDasharray={selectedImage?.id === region.id ? "0" : "5,5"}
                    />
                    <text
                      x={region.x + 5}
                      y={region.y + 15}
                      fill="white"
                      fontSize="12"
                      fontWeight="bold"
                      style={{ textShadow: '1px 1px 2px black' }}
                    >
                      {index + 1}
                    </text>
                  </g>
                ))}
              </svg>
              
              {/* Hidden canvas for processing */}
              <canvas ref={canvasRef} className="hidden" />
            </div>
          </div>

          {/* Instructions */}
          <div className="mt-6 max-w-2xl text-center">
            <div className="bg-blue-900/30 border border-blue-700 rounded-lg p-4">
              <p className="text-blue-200 flex items-center justify-center gap-2">
                <Download size={20} />
                Click on any highlighted region in the magazine page to download that image
              </p>
              <p className="text-blue-300 text-sm mt-2">
                Detected {detectedImages.length} image regions on this page
              </p>
            </div>
          </div>

          {/* Keyboard shortcuts */}
          <div className="mt-4 text-sm text-gray-400">
            <p>Use arrow keys: ← Previous | → Next</p>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center h-[80vh]">
          <div className="text-center">
            <div className="text-6xl mb-4">📚</div>
            <h2 className="text-2xl font-bold mb-2">No Magazine Loaded</h2>
            <p className="text-gray-400 mb-6">
              Click the button above to load a folder of magazine page scans
            </p>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-lg font-medium transition"
            >
              Select Magazine Folder
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MagazineViewer;