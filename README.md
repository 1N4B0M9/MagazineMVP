# Digital Magazine Viewer

A sophisticated React-based application for viewing digital magazine pages and intelligently extracting individual images from them using advanced computer vision techniques.

## 🎯 What This Application Does

This website transforms your collection of magazine page scans into an interactive viewer that can automatically detect and extract individual images from each page. Instead of manually cropping images, the application uses edge detection algorithms to identify image boundaries and allows you to download them with a single click.

## 🚀 Key Features

### **Smart Image Detection**
- **Advanced Edge Detection**: Uses Sobel operator to detect actual image boundaries
- **Contour Analysis**: Implements flood-fill algorithms to find connected image regions
- **Intelligent Filtering**: Automatically filters out regions that are too small, too large, or have extreme aspect ratios
- **Adaptive Fallback**: Falls back to intelligent grid detection when edge detection doesn't find suitable regions

### **Interactive Magazine Viewer**
- **Page Navigation**: Browse through magazine pages with arrow buttons or keyboard controls
- **Zoom Controls**: Zoom in/out for detailed viewing (0.5x to 2x)
- **Visual Overlays**: See detected image regions highlighted with numbered overlays
- **Detection Toggle**: Switch between "Advanced" (edge detection) and "Simple" (grid) modes

### **Image Extraction**
- **One-Click Download**: Click any highlighted region to download that image portion
- **Automatic Naming**: Downloaded files are automatically named with page number and region ID
- **High Quality**: Extracts images at original resolution with JPEG compression

## 🛠️ How It Works

### **1. Image Loading**
- Load a folder of magazine page scans (JPEG, JPG, PNG)
- Images are automatically sorted by filename
- Each page is processed in real-time for image detection

### **2. Advanced Detection Process**
```
1. Convert image to grayscale
2. Apply Sobel edge detection operator
3. Find connected edge regions using flood-fill
4. Filter regions by size and aspect ratio
5. Display numbered overlays on detected regions
```

### **3. Region Detection Algorithm**
- **Edge Detection**: Identifies boundaries between different image elements
- **Connected Components**: Groups connected edges into coherent regions
- **Size Filtering**: Keeps regions between 5% and 80% of image dimensions
- **Aspect Ratio Filtering**: Rejects regions that are too thin or too wide
- **Quality Assurance**: Only shows regions likely to contain actual images

### **4. User Interaction**
- Click on any numbered region to extract and download that image
- Toggle between detection methods to compare results
- Use zoom and navigation controls for optimal viewing

## 🎮 How to Use

### **Getting Started**
1. **Install and Run**:
   ```bash
   npm install
   npm run dev
   ```
   Opens at `http://localhost:3000`

2. **Load Your Magazine**:
   - Click "Load Magazine Folder"
   - Select your folder of magazine page images
   - Wait for automatic processing

3. **Browse and Extract**:
   - Navigate pages with arrow buttons or keyboard (← →)
   - Zoom in/out for better viewing
   - Click numbered regions to download images
   - Toggle detection methods to compare results

### **Detection Modes**
- **Advanced Mode**: Uses edge detection and contour analysis (recommended)
- **Simple Mode**: Uses adaptive grid based on image aspect ratio (fallback)

## 🔧 Technical Architecture

### **Frontend Stack**
- **React 18**: Modern component-based UI
- **Vite**: Fast development server and build tool
- **Canvas API**: Image processing and manipulation
- **Tailwind CSS**: Responsive styling

### **Image Processing Pipeline**
```javascript
1. Load image into HTML5 Canvas
2. Convert to grayscale (RGB → Luminance)
3. Apply Sobel edge detection (Gx, Gy gradients)
4. Threshold edge magnitude (> 50)
5. Flood-fill connected components
6. Filter by size and aspect ratio
7. Generate bounding boxes
8. Overlay on original image
```

### **Performance Optimizations**
- **Real-time Processing**: Detection runs on each page load
- **Efficient Algorithms**: Optimized edge detection and flood-fill
- **Memory Management**: Proper cleanup of canvas and image data
- **Responsive Design**: Works on desktop and mobile devices

## 📁 Project Structure

```
Magazine/
├── src/
│   ├── MagazineViewer.jsx    # Main component with detection logic
│   ├── main.jsx             # React app entry point
│   └── index.css            # Global styles and theming
├── VB Magazine JPEGs/       # Your magazine page images
├── index.html               # HTML template with Tailwind CSS
├── package.json             # Dependencies and scripts
├── vite.config.js           # Vite configuration
└── README.md               # This documentation
```

## 🎨 Visual Interface

### **Header Controls**
- Page counter and navigation
- Zoom in/out buttons
- Detection mode toggle (Advanced/Simple)

### **Main Viewer**
- Full-page magazine display
- Numbered region overlays
- Click-to-extract functionality
- Responsive zoom controls

### **Information Panel**
- Detection status and region count
- Usage instructions
- Keyboard shortcuts

## 🔍 Detection Quality

The advanced detection algorithm is designed to:
- ✅ **Identify Real Images**: Focus on actual image content, not text or backgrounds
- ✅ **Handle Various Sizes**: Detect both large and small images on the same page
- ✅ **Filter Noise**: Ignore text blocks, borders, and other non-image elements
- ✅ **Maintain Quality**: Preserve aspect ratios and image boundaries
- ✅ **Provide Fallback**: Gracefully handle pages where edge detection fails

## 🚀 Development

### **Available Scripts**
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

### **Customization**
- Adjust edge detection threshold in `detectImageRegions()`
- Modify region size filters for different image types
- Add new detection algorithms in the processing pipeline
- Customize UI styling with Tailwind classes

## 🎯 Use Cases

- **Digital Archiving**: Extract images from scanned magazines and books
- **Content Creation**: Quickly isolate images for presentations or articles
- **Research**: Analyze image placement and composition in publications
- **Education**: Study magazine layout and design patterns
- **Personal Projects**: Organize and catalog image collections

This application transforms the tedious process of manual image extraction into an automated, intelligent workflow that saves time and ensures consistent results.
