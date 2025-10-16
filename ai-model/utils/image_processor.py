import numpy as np
import cv2
from PIL import Image, ImageEnhance, ImageFilter
import logging
from typing import Tuple, Optional, List
import base64
import io

logger = logging.getLogger(__name__)

class ImageProcessor:
    """
    Utility class for processing and enhancing drawing images
    """
    
    def __init__(self):
        self.supported_formats = ['PNG', 'JPEG', 'JPG', 'GIF', 'BMP', 'WEBP']
        self.max_image_size = 10 * 1024 * 1024  # 10MB
        self.target_size = (224, 224)
        
    def preprocess(self, image: np.ndarray) -> np.ndarray:
        """
        Preprocess image for AI model input
        """
        try:
            # Convert to PIL Image if numpy array
            if isinstance(image, np.ndarray):
                if len(image.shape) == 3 and image.shape[2] == 4:  # RGBA
                    pil_image = Image.fromarray(image, 'RGBA')
                    # Convert RGBA to RGB with white background
                    background = Image.new('RGB', pil_image.size, (255, 255, 255))
                    background.paste(pil_image, mask=pil_image.split()[-1])
                    pil_image = background
                elif len(image.shape) == 3:  # RGB
                    pil_image = Image.fromarray(image, 'RGB')
                else:  # Grayscale
                    pil_image = Image.fromarray(image, 'L')
                    pil_image = pil_image.convert('RGB')
            else:
                pil_image = image
            
            # Resize to target size
            pil_image = pil_image.resize(self.target_size, Image.Resampling.LANCZOS)
            
            # Enhance the image
            enhanced_image = self.enhance_drawing(pil_image)
            
            # Convert back to numpy array
            processed_array = np.array(enhanced_image)
            
            return processed_array
            
        except Exception as e:
            logger.error(f"Image preprocessing error: {str(e)}")
            # Return a blank image as fallback
            return np.zeros((*self.target_size, 3), dtype=np.uint8)
    
    def enhance_drawing(self, image: Image.Image) -> Image.Image:
        """
        Enhance drawing quality for better AI recognition
        """
        try:
            # Convert to grayscale for processing
            gray = image.convert('L')
            
            # Enhance contrast
            enhancer = ImageEnhance.Contrast(gray)
            contrast_enhanced = enhancer.enhance(1.5)
            
            # Enhance sharpness
            enhancer = ImageEnhance.Sharpness(contrast_enhanced)
            sharp_enhanced = enhancer.enhance(1.3)
            
            # Apply slight blur to reduce noise
            blurred = sharp_enhanced.filter(ImageFilter.GaussianBlur(radius=0.5))
            
            # Convert back to RGB
            enhanced = blurred.convert('RGB')
            
            return enhanced
            
        except Exception as e:
            logger.error(f"Image enhancement error: {str(e)}")
            return image
    
    def normalize_canvas(self, image: np.ndarray) -> np.ndarray:
        """
        Normalize drawing canvas (remove background, center content)
        """
        try:
            # Convert to grayscale for processing
            if len(image.shape) == 3:
                gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
            else:
                gray = image.copy()
            
            # Threshold to separate drawing from background
            _, binary = cv2.threshold(gray, 240, 255, cv2.THRESH_BINARY_INV)
            
            # Find contours
            contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            if contours:
                # Find bounding box of all contours
                all_contours = np.vstack(contours)
                x, y, w, h = cv2.boundingRect(all_contours)
                
                # Add padding
                padding = 20
                x = max(0, x - padding)
                y = max(0, y - padding)
                w = min(gray.shape[1] - x, w + 2 * padding)
                h = min(gray.shape[0] - y, h + 2 * padding)
                
                # Crop to content area
                if len(image.shape) == 3:
                    cropped = image[y:y+h, x:x+w]
                else:
                    cropped = image[y:y+h, x:x+w]
                
                return cropped
            
            return image
            
        except Exception as e:
            logger.error(f"Canvas normalization error: {str(e)}")
            return image
    
    def clean_drawing(self, image: np.ndarray) -> np.ndarray:
        """
        Clean up drawing by removing noise and enhancing lines
        """
        try:
            # Convert to grayscale
            if len(image.shape) == 3:
                gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
            else:
                gray = image.copy()
            
            # Remove noise with morphological operations
            kernel = np.ones((2, 2), np.uint8)
            
            # Opening to remove noise
            opened = cv2.morphologyEx(gray, cv2.MORPH_OPEN, kernel)
            
            # Closing to fill small gaps
            closed = cv2.morphologyEx(opened, cv2.MORPH_CLOSE, kernel)
            
            # Enhance edges
            edges = cv2.Canny(closed, 50, 150)
            
            # Dilate edges slightly to make them more prominent
            dilated_edges = cv2.dilate(edges, kernel, iterations=1)
            
            # Combine with original
            cleaned = cv2.bitwise_or(closed, dilated_edges)
            
            # Convert back to original format
            if len(image.shape) == 3:
                cleaned_rgb = cv2.cvtColor(cleaned, cv2.COLOR_GRAY2RGB)
                return cleaned_rgb
            else:
                return cleaned
                
        except Exception as e:
            logger.error(f"Drawing cleaning error: {str(e)}")
            return image
    
    def extract_stroke_features(self, image: np.ndarray) -> dict:
        """
        Extract stroke-based features from the drawing
        """
        try:
            features = {}
            
            # Convert to grayscale
            if len(image.shape) == 3:
                gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
            else:
                gray = image.copy()
            
            # Threshold to get binary image
            _, binary = cv2.threshold(gray, 240, 255, cv2.THRESH_BINARY_INV)
            
            # Calculate stroke density
            stroke_pixels = np.sum(binary > 0)
            total_pixels = binary.shape[0] * binary.shape[1]
            features['stroke_density'] = stroke_pixels / total_pixels
            
            # Find contours for stroke analysis
            contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            if contours:
                # Number of separate strokes/components
                features['stroke_count'] = len(contours)
                
                # Average stroke length
                total_perimeter = sum(cv2.arcLength(contour, False) for contour in contours)
                features['average_stroke_length'] = total_perimeter / len(contours)
                
                # Stroke complexity (based on contour approximation)
                complexities = []
                for contour in contours:
                    epsilon = 0.02 * cv2.arcLength(contour, True)
                    approx = cv2.approxPolyDP(contour, epsilon, True)
                    complexities.append(len(approx))
                
                features['average_complexity'] = np.mean(complexities) if complexities else 0
                
                # Bounding box aspect ratio
                if contours:
                    all_contours = np.vstack(contours)
                    x, y, w, h = cv2.boundingRect(all_contours)
                    features['aspect_ratio'] = w / h if h > 0 else 1
                    features['bounding_area_ratio'] = (w * h) / total_pixels
            else:
                features.update({
                    'stroke_count': 0,
                    'average_stroke_length': 0,
                    'average_complexity': 0,
                    'aspect_ratio': 1,
                    'bounding_area_ratio': 0
                })
            
            # Line detection
            edges = cv2.Canny(binary, 50, 150)
            lines = cv2.HoughLinesP(edges, 1, np.pi/180, threshold=30, minLineLength=20, maxLineGap=10)
            features['line_count'] = len(lines) if lines is not None else 0
            
            # Circle detection
            circles = cv2.HoughCircles(
                gray, cv2.HOUGH_GRADIENT, 1, 20,
                param1=50, param2=30, minRadius=5, maxRadius=100
            )
            features['circle_count'] = len(circles[0]) if circles is not None else 0
            
            return features
            
        except Exception as e:
            logger.error(f"Stroke feature extraction error: {str(e)}")
            return {
                'stroke_density': 0,
                'stroke_count': 0,
                'average_stroke_length': 0,
                'average_complexity': 0,
                'aspect_ratio': 1,
                'bounding_area_ratio': 0,
                'line_count': 0,
                'circle_count': 0
            }
    
    def validate_image(self, image_data: str) -> bool:
        """
        Validate image data format and size
        """
        try:
            # Check if it's a valid data URL
            if not image_data.startswith('data:image/'):
                return False
            
            # Extract format and data
            header, data = image_data.split(',', 1)
            format_info = header.split(';')[0].split('/')[1].upper()
            
            # Check supported format
            if format_info not in self.supported_formats:
                return False
            
            # Check size
            data_size = len(data) * 3 / 4  # Approximate size after base64 decoding
            if data_size > self.max_image_size:
                return False
            
            # Try to decode and load
            image_bytes = base64.b64decode(data)
            image = Image.open(io.BytesIO(image_bytes))
            
            # Check image dimensions (reasonable limits)
            width, height = image.size
            if width > 4000 or height > 4000 or width < 10 or height < 10:
                return False
            
            return True
            
        except Exception as e:
            logger.error(f"Image validation error: {str(e)}")
            return False
    
    def convert_to_standard_format(self, image: Image.Image) -> Image.Image:
        """
        Convert image to standard RGB format
        """
        try:
            if image.mode == 'RGBA':
                # Create white background
                background = Image.new('RGB', image.size, (255, 255, 255))
                background.paste(image, mask=image.split()[-1])
                return background
            elif image.mode == 'L':
                # Convert grayscale to RGB
                return image.convert('RGB')
            elif image.mode == 'RGB':
                return image
            else:
                # Convert any other mode to RGB
                return image.convert('RGB')
                
        except Exception as e:
            logger.error(f"Format conversion error: {str(e)}")
            return image
    
    def resize_maintaining_aspect(self, image: Image.Image, target_size: Tuple[int, int]) -> Image.Image:
        """
        Resize image while maintaining aspect ratio
        """
        try:
            original_width, original_height = image.size
            target_width, target_height = target_size
            
            # Calculate scaling factor
            scale_w = target_width / original_width
            scale_h = target_height / original_height
            scale = min(scale_w, scale_h)
            
            # Calculate new size
            new_width = int(original_width * scale)
            new_height = int(original_height * scale)
            
            # Resize image
            resized = image.resize((new_width, new_height), Image.Resampling.LANCZOS)
            
            # Create new image with target size and paste resized image
            result = Image.new('RGB', target_size, (255, 255, 255))
            
            # Calculate position to center the image
            x = (target_width - new_width) // 2
            y = (target_height - new_height) // 2
            
            result.paste(resized, (x, y))
            
            return result
            
        except Exception as e:
            logger.error(f"Aspect-preserving resize error: {str(e)}")
            return image.resize(target_size, Image.Resampling.LANCZOS)
    
    def get_image_stats(self, image: np.ndarray) -> dict:
        """
        Get statistical information about the image
        """
        try:
            stats = {}
            
            if len(image.shape) == 3:
                gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
            else:
                gray = image
            
            stats['mean_intensity'] = np.mean(gray)
            stats['std_intensity'] = np.std(gray)
            stats['min_intensity'] = np.min(gray)
            stats['max_intensity'] = np.max(gray)
            
            # Calculate histogram
            hist = cv2.calcHist([gray], [0], None, [256], [0, 256])
            stats['histogram_peak'] = np.argmax(hist)
            stats['histogram_entropy'] = -np.sum((hist + 1e-10) * np.log2(hist + 1e-10))
            
            return stats
            
        except Exception as e:
            logger.error(f"Image stats calculation error: {str(e)}")
            return {
                'mean_intensity': 0,
                'std_intensity': 0,
                'min_intensity': 0,
                'max_intensity': 255,
                'histogram_peak': 128,
                'histogram_entropy': 0
            }
