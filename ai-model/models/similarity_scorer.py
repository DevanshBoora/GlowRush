import numpy as np
import cv2
import torch
import torch.nn as nn
import torchvision.transforms as transforms
from PIL import Image
import logging
from typing import List, Dict, Optional, Tuple
import asyncio
import os
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import re

logger = logging.getLogger(__name__)

class SimilarityScorer:
    """
    AI model for calculating similarity between drawings and prompts
    """
    
    def __init__(self):
        self.is_loaded = False
        self.model = None
        self.model_type = "Hybrid-Similarity"
        self.version = "1.0.0"
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        
        # Enhanced feature weights for more accurate similarity
        self.feature_weights = {
            'visual_similarity': 0.25,      # Overall visual appearance
            'structural_similarity': 0.20,   # Feature detection accuracy
            'geometric_similarity': 0.20,    # Shape and proportion accuracy
            'color_similarity': 0.15,       # Color usage accuracy
            'spatial_similarity': 0.10,     # Element positioning
            'stroke_similarity': 0.10       # Drawing technique and style
        }
        
        # Prompt-to-feature mappings
        self.prompt_features = {
            # Animals
            'cat': ['circular_shapes', 'symmetrical', 'detailed_features', 'organic_shapes'],
            'dog': ['elongated_horizontal', 'detailed_features', 'organic_shapes'],
            'bird': ['small_circular', 'linear_elements', 'symmetrical'],
            'fish': ['elongated_horizontal', 'curved_lines', 'organic_shapes'],
            'elephant': ['large_circular', 'curved_lines', 'detailed_features'],
            
            # Vehicles
            'car': ['rectangular', 'circular_shapes', 'symmetrical', 'geometric_shapes'],
            'bicycle': ['circular_shapes', 'linear_elements', 'symmetrical'],
            'airplane': ['elongated_horizontal', 'symmetrical', 'geometric_shapes'],
            'boat': ['elongated_horizontal', 'curved_lines'],
            
            # Objects
            'house': ['rectangular', 'geometric_shapes', 'symmetrical', 'linear_elements'],
            'tree': ['linear_elements', 'organic_shapes', 'branching'],
            'flower': ['circular_shapes', 'organic_shapes', 'symmetrical', 'detailed_features'],
            'sun': ['circular_shapes', 'linear_elements', 'symmetrical'],
            'moon': ['circular_shapes', 'curved_lines'],
            'star': ['linear_elements', 'symmetrical', 'pointed'],
            'heart': ['curved_lines', 'symmetrical', 'organic_shapes'],
            
            # Food
            'apple': ['circular_shapes', 'organic_shapes', 'symmetrical'],
            'banana': ['elongated_curved', 'organic_shapes'],
            'pizza': ['circular_shapes', 'detailed_features'],
            'cake': ['rectangular', 'detailed_features', 'layered'],
            
            # Shapes
            'circle': ['circular_shapes', 'symmetrical', 'simple'],
            'square': ['rectangular', 'geometric_shapes', 'symmetrical'],
            'triangle': ['geometric_shapes', 'pointed', 'symmetrical'],
        }
        
        # Expected colors for each drawing type (matching our AI reference drawings)
        self.expected_colors = {
            'house': ['#74b9ff', '#e17055', '#6c5ce7', '#fdcb6e', '#8b4513', '#2d3436'],  # blue, orange, purple, yellow, brown, gray
            'cat': ['#fd79a8', '#fdcb6e', '#2d3436', '#8b4513', '#00b894'],  # pink, yellow, gray, brown, teal
            'sun': ['#fdcb6e', '#e17055', '#2d3436', '#fd79a8'],  # yellow, orange, gray, pink
            'tree': ['#8b4513', '#00b894', '#2d3436'],  # brown, teal, gray
            'car': ['#e17055', '#74b9ff', '#2d3436', '#fdcb6e'],  # orange, blue, gray, yellow
            'flower': ['#00b894', '#fd79a8', '#fdcb6e', '#2d3436'],  # teal, pink, yellow, gray
            'fish': ['#74b9ff', '#0984e3', '#2d3436'],  # light blue, blue, gray
            'rocket': ['#e17055', '#6c5ce7', '#74b9ff', '#fdcb6e']  # orange, purple, blue, yellow
        }
        
        # Semantic similarity keywords
        self.semantic_keywords = {
            'cat': ['pet', 'animal', 'feline', 'whiskers', 'tail', 'ears'],
            'dog': ['pet', 'animal', 'canine', 'tail', 'ears', 'paws'],
            'house': ['home', 'building', 'roof', 'door', 'window'],
            'car': ['vehicle', 'wheels', 'transport', 'automobile'],
            'tree': ['plant', 'leaves', 'branches', 'trunk', 'nature'],
            'flower': ['plant', 'petals', 'bloom', 'nature', 'garden'],
            'sun': ['bright', 'yellow', 'light', 'rays', 'sky'],
            'moon': ['night', 'crescent', 'space', 'sky', 'lunar'],
        }

    async def initialize(self):
        """Initialize the similarity scoring model"""
        try:
            logger.info("Initializing similarity scorer...")
            
            # Try to load a pre-trained similarity model
            model_path = "models/pretrained/similarity_scorer.pth"
            
            if os.path.exists(model_path):
                await self.load_pretrained_model(model_path)
            else:
                # Create a hybrid similarity scorer
                await self.create_hybrid_scorer()
            
            self.is_loaded = True
            logger.info(f"Similarity scorer initialized on {self.device}")
            
        except Exception as e:
            logger.error(f"Failed to initialize similarity scorer: {str(e)}")
            self.is_loaded = True  # Use fallback methods

    async def load_pretrained_model(self, model_path: str):
        """Load a pre-trained similarity model"""
        try:
            self.model = torch.load(model_path, map_location=self.device)
            self.model.eval()
            logger.info("Loaded pre-trained similarity scorer")
            
        except Exception as e:
            logger.error(f"Failed to load pre-trained model: {str(e)}")
            await self.create_hybrid_scorer()

    async def create_hybrid_scorer(self):
        """Create a hybrid similarity scoring system"""
        try:
            # Create a simple neural network for feature comparison
            class FeatureSimilarityNet(nn.Module):
                def __init__(self, input_dim=512):
                    super().__init__()
                    self.fc1 = nn.Linear(input_dim, 256)
                    self.fc2 = nn.Linear(256, 128)
                    self.fc3 = nn.Linear(128, 64)
                    self.fc4 = nn.Linear(64, 1)
                    self.dropout = nn.Dropout(0.3)
                    self.relu = nn.ReLU()
                    self.sigmoid = nn.Sigmoid()
                
                def forward(self, x):
                    x = self.relu(self.fc1(x))
                    x = self.dropout(x)
                    x = self.relu(self.fc2(x))
                    x = self.dropout(x)
                    x = self.relu(self.fc3(x))
                    x = self.sigmoid(self.fc4(x))
                    return x
            
            self.model = FeatureSimilarityNet().to(self.device)
            self.model.eval()
            
            logger.info("Created hybrid similarity scorer")
            
        except Exception as e:
            logger.error(f"Failed to create hybrid scorer: {str(e)}")
            self.model = None

    async def calculate_similarity(
        self, 
        image: np.ndarray, 
        prompt: str,
        detected_features: List[str],
        prompt_features: Dict
    ) -> float:
        """
        Calculate similarity score between drawing and prompt
        """
        try:
            # Calculate different types of similarity
            visual_sim = await self.calculate_visual_similarity(image, prompt)
            structural_sim = await self.calculate_structural_similarity(detected_features, prompt)
            geometric_sim = await self.calculate_geometric_similarity(image, prompt)
            color_sim = await self.calculate_color_similarity(image, prompt)
            spatial_sim = await self.calculate_spatial_similarity(image, prompt)
            stroke_sim = await self.calculate_stroke_similarity(image, prompt)
            
            # Weighted combination with all new metrics
            total_similarity = (
                visual_sim * self.feature_weights['visual_similarity'] +
                structural_sim * self.feature_weights['structural_similarity'] +
                geometric_sim * self.feature_weights['geometric_similarity'] +
                color_sim * self.feature_weights['color_similarity'] +
                spatial_sim * self.feature_weights['spatial_similarity'] +
                stroke_sim * self.feature_weights['stroke_similarity']
            )
            
            # Normalize to 0-100 scale
            return min(100, max(0, total_similarity * 100))
            
        except Exception as e:
            logger.error(f"Similarity calculation error: {str(e)}")
            return await self.fallback_similarity(detected_features, prompt)

    async def calculate_visual_similarity(self, image: np.ndarray, prompt: str) -> float:
        """Calculate visual similarity using image features"""
        try:
            if self.model is None:
                return await self.basic_visual_similarity(image, prompt)
            
            # Extract visual features from the image
            features = await self.extract_visual_features(image)
            
            # Get expected features for the prompt
            expected_features = self.get_expected_visual_features(prompt)
            
            # Calculate similarity using the neural network
            combined_features = np.concatenate([features, expected_features])
            feature_tensor = torch.FloatTensor(combined_features).unsqueeze(0).to(self.device)
            
            with torch.no_grad():
                similarity = self.model(feature_tensor).item()
            
            return similarity
            
        except Exception as e:
            logger.error(f"Visual similarity error: {str(e)}")
            return await self.basic_visual_similarity(image, prompt)

    async def basic_visual_similarity(self, image: np.ndarray, prompt: str) -> float:
        """Basic visual similarity using traditional CV methods"""
        try:
            # Convert to grayscale
            if len(image.shape) == 3:
                gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
            else:
                gray = image
            
            # Calculate basic image statistics
            mean_intensity = np.mean(gray)
            std_intensity = np.std(gray)
            
            # Edge density
            edges = cv2.Canny(gray, 50, 150)
            edge_density = np.sum(edges > 0) / (edges.shape[0] * edges.shape[1])
            
            # Contour complexity
            contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            contour_count = len(contours)
            
            # Map prompt to expected characteristics
            expected_complexity = self.get_expected_complexity(prompt)
            
            # Calculate similarity based on complexity match
            complexity_score = 1 - abs(edge_density - expected_complexity['edge_density'])
            contour_score = 1 - abs(contour_count - expected_complexity['contour_count']) / 20
            
            return (complexity_score + contour_score) / 2
            
        except Exception as e:
            logger.error(f"Basic visual similarity error: {str(e)}")
            return 0.5

    async def calculate_structural_similarity(self, detected_features: List[str], prompt: str) -> float:
        """Calculate structural similarity based on detected features"""
        try:
            expected_features = self.prompt_features.get(prompt.lower(), [])
            
            if not expected_features:
                return 0.5  # Neutral score for unknown prompts
            
            # Calculate feature overlap
            detected_set = set(detected_features)
            expected_set = set(expected_features)
            
            if not expected_set:
                return 0.5
            
            # Jaccard similarity
            intersection = len(detected_set.intersection(expected_set))
            union = len(detected_set.union(expected_set))
            
            if union == 0:
                return 0.0
            
            jaccard_sim = intersection / union
            
            # Boost score if key features are present
            key_features_present = sum(1 for f in expected_features[:2] if f in detected_features)
            key_feature_bonus = key_features_present / min(2, len(expected_features))
            
            return (jaccard_sim + key_feature_bonus) / 2
            
        except Exception as e:
            logger.error(f"Structural similarity error: {str(e)}")
            return 0.5

    async def calculate_semantic_similarity(self, detected_features: List[str], prompt: str) -> float:
        """Calculate semantic similarity using keyword matching"""
        try:
            prompt_keywords = self.semantic_keywords.get(prompt.lower(), [])
            
            if not prompt_keywords:
                return 0.5  # Neutral score for unknown prompts
            
            # Convert features to text for semantic analysis
            feature_text = ' '.join(detected_features)
            prompt_text = ' '.join(prompt_keywords + [prompt])
            
            # Simple keyword matching
            matches = 0
            for keyword in prompt_keywords:
                if keyword in feature_text.lower():
                    matches += 1
            
            if len(prompt_keywords) == 0:
                return 0.5
            
            semantic_score = matches / len(prompt_keywords)
            
            # Direct prompt match bonus
            if prompt.lower() in feature_text.lower():
                semantic_score += 0.3
            
            return min(1.0, semantic_score)
            
        except Exception as e:
            logger.error(f"Semantic similarity error: {str(e)}")
            return 0.5

    async def calculate_geometric_similarity(self, image: np.ndarray, prompt: str) -> float:
        """Calculate geometric similarity based on shape analysis"""
        try:
            # Convert to grayscale
            if len(image.shape) == 3:
                gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
            else:
                gray = image
            
            # Analyze geometric properties
            edges = cv2.Canny(gray, 50, 150)
            contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            geometric_score = 0.5  # Default neutral score
            
            if contours:
                # Analyze the largest contour
                largest_contour = max(contours, key=cv2.contourArea)
                area = cv2.contourArea(largest_contour)
                
                if area > 100:  # Only analyze significant contours
                    perimeter = cv2.arcLength(largest_contour, True)
                    
                    if perimeter > 0:
                        # Circularity
                        circularity = 4 * np.pi * area / (perimeter * perimeter)
                        
                        # Aspect ratio
                        x, y, w, h = cv2.boundingRect(largest_contour)
                        aspect_ratio = w / h if h > 0 else 1
                        
                        # Match geometric properties to prompt expectations
                        expected_geometry = self.get_expected_geometry(prompt)
                        
                        circularity_match = 1 - abs(circularity - expected_geometry['circularity'])
                        aspect_match = 1 - abs(aspect_ratio - expected_geometry['aspect_ratio']) / 2
                        
                        geometric_score = (circularity_match + aspect_match) / 2
            
            return max(0, min(1, geometric_score))
            
        except Exception as e:
            logger.error(f"Geometric similarity error: {str(e)}")
            return 0.5

    def get_expected_complexity(self, prompt: str) -> Dict:
        """Get expected visual complexity for a prompt"""
        complexity_map = {
            # Simple objects
            'circle': {'edge_density': 0.1, 'contour_count': 1},
            'square': {'edge_density': 0.1, 'contour_count': 1},
            'triangle': {'edge_density': 0.1, 'contour_count': 1},
            'sun': {'edge_density': 0.2, 'contour_count': 2},
            'moon': {'edge_density': 0.1, 'contour_count': 1},
            'star': {'edge_density': 0.2, 'contour_count': 1},
            'heart': {'edge_density': 0.15, 'contour_count': 1},
            
            # Medium complexity
            'house': {'edge_density': 0.25, 'contour_count': 3},
            'car': {'edge_density': 0.3, 'contour_count': 4},
            'cat': {'edge_density': 0.3, 'contour_count': 3},
            'dog': {'edge_density': 0.3, 'contour_count': 3},
            'tree': {'edge_density': 0.4, 'contour_count': 5},
            'flower': {'edge_density': 0.35, 'contour_count': 4},
            
            # Complex objects
            'bicycle': {'edge_density': 0.5, 'contour_count': 8},
            'airplane': {'edge_density': 0.4, 'contour_count': 5},
            'elephant': {'edge_density': 0.45, 'contour_count': 4},
        }
        
        return complexity_map.get(prompt.lower(), {'edge_density': 0.3, 'contour_count': 3})

    def get_expected_geometry(self, prompt: str) -> Dict:
        """Get expected geometric properties for a prompt"""
        geometry_map = {
            # Circular objects
            'sun': {'circularity': 0.8, 'aspect_ratio': 1.0},
            'moon': {'circularity': 0.8, 'aspect_ratio': 1.0},
            'circle': {'circularity': 0.9, 'aspect_ratio': 1.0},
            'apple': {'circularity': 0.7, 'aspect_ratio': 0.9},
            
            # Rectangular objects
            'house': {'circularity': 0.2, 'aspect_ratio': 1.2},
            'car': {'circularity': 0.3, 'aspect_ratio': 2.0},
            'square': {'circularity': 0.2, 'aspect_ratio': 1.0},
            
            # Elongated objects
            'banana': {'circularity': 0.3, 'aspect_ratio': 3.0},
            'fish': {'circularity': 0.4, 'aspect_ratio': 2.5},
            
            # Vertical objects
            'tree': {'circularity': 0.2, 'aspect_ratio': 0.5},
            
            # Irregular objects
            'star': {'circularity': 0.3, 'aspect_ratio': 1.0},
            'heart': {'circularity': 0.5, 'aspect_ratio': 1.1},
        }
        
        return geometry_map.get(prompt.lower(), {'circularity': 0.5, 'aspect_ratio': 1.0})

    async def extract_visual_features(self, image: np.ndarray) -> np.ndarray:
        """Extract visual features from image for neural network"""
        try:
            # Convert to grayscale
            if len(image.shape) == 3:
                gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
            else:
                gray = image
            
            # Resize to standard size
            resized = cv2.resize(gray, (64, 64))
            
            # Flatten and normalize
            features = resized.flatten().astype(np.float32) / 255.0
            
            return features
            
        except Exception as e:
            logger.error(f"Feature extraction error: {str(e)}")
            return np.zeros(64*64, dtype=np.float32)

    def get_expected_visual_features(self, prompt: str) -> np.ndarray:
        """Get expected visual features for a prompt"""
        # This would ideally be learned from training data
        # For now, create synthetic expected features
        feature_dim = 64 * 64
        
        # Create different patterns for different prompts
        if prompt.lower() in ['circle', 'sun', 'moon']:
            # Circular pattern
            features = np.zeros(feature_dim)
            center = feature_dim // 2
            for i in range(feature_dim):
                dist = abs(i - center)
                if dist < feature_dim // 8:
                    features[i] = 1.0 - (dist / (feature_dim // 8))
        else:
            # Random pattern based on prompt hash
            np.random.seed(hash(prompt.lower()) % 2**32)
            features = np.random.random(feature_dim).astype(np.float32)
        
        return features

    def calculate_confidence(self, detected_features: List[str], prompt_features: Dict) -> float:
        """Calculate confidence in the similarity score"""
        try:
            # Base confidence
            confidence = 0.7
            
            # Boost confidence if many features detected
            if len(detected_features) > 5:
                confidence += 0.1
            elif len(detected_features) < 2:
                confidence -= 0.2
            
            # Boost confidence if expected features are present
            expected_features = self.prompt_features.get(prompt_features.get('prompt', '').lower(), [])
            if expected_features:
                overlap = len(set(detected_features).intersection(set(expected_features)))
                confidence += (overlap / len(expected_features)) * 0.2
            
            return max(0.1, min(1.0, confidence))
            
        except Exception as e:
            logger.error(f"Confidence calculation error: {str(e)}")
            return 0.5

    async def fallback_similarity(self, detected_features: List[str], prompt: str) -> float:
        """Fallback similarity calculation"""
        try:
            # Simple keyword matching
            prompt_lower = prompt.lower()
            feature_text = ' '.join(detected_features).lower()
            
            # Direct match
            if prompt_lower in feature_text:
                return 80.0
            
            # Partial matches
            matches = 0
            prompt_words = prompt_lower.split()
            for word in prompt_words:
                if word in feature_text:
                    matches += 1
            
            if prompt_words:
                base_score = (matches / len(prompt_words)) * 60
            else:
                base_score = 40
            
            # Add randomness for variety
            import random
            random.seed(hash(prompt + str(len(detected_features))) % 2**32)
            variation = random.uniform(-15, 15)
            
            return max(20, min(95, base_score + variation))
            
        except Exception as e:
            logger.error(f"Fallback similarity error: {str(e)}")
            return 50.0

    async def calculate_color_similarity(self, image: np.ndarray, prompt: str) -> float:
        """Calculate color similarity based on expected colors for the prompt"""
        try:
            expected_colors = self.expected_colors.get(prompt.lower(), [])
            if not expected_colors:
                return 0.7  # Neutral score for unknown prompts
            
            # Extract dominant colors from the image
            detected_colors = self.extract_dominant_colors(image)
            
            # Convert hex colors to RGB for comparison
            expected_rgb = [self.hex_to_rgb(color) for color in expected_colors]
            
            # Calculate color matching score
            color_matches = 0
            total_expected = len(expected_colors)
            
            for expected_color in expected_rgb:
                best_match_distance = float('inf')
                for detected_color in detected_colors:
                    # Calculate color distance in RGB space
                    distance = np.sqrt(sum((a - b) ** 2 for a, b in zip(expected_color, detected_color)))
                    best_match_distance = min(best_match_distance, distance)
                
                # If close enough (within 50 RGB units), count as match
                if best_match_distance < 50:
                    color_matches += 1
            
            # Calculate score with bonus for using correct colors
            base_score = color_matches / total_expected if total_expected > 0 else 0.5
            
            # Bonus for using multiple expected colors
            if color_matches >= 2:
                base_score += 0.2
            
            return min(1.0, base_score)
            
        except Exception as e:
            logger.error(f"Color similarity error: {str(e)}")
            return 0.5

    async def calculate_spatial_similarity(self, image: np.ndarray, prompt: str) -> float:
        """Calculate spatial relationship similarity"""
        try:
            # Convert to grayscale for analysis
            if len(image.shape) == 3:
                gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
            else:
                gray = image
            
            # Detect contours for spatial analysis
            edges = cv2.Canny(gray, 50, 150)
            contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            if len(contours) < 2:
                return 0.6  # Neutral score for simple drawings
            
            # Analyze spatial relationships based on prompt expectations
            spatial_score = self.analyze_spatial_relationships(contours, prompt)
            
            return spatial_score
            
        except Exception as e:
            logger.error(f"Spatial similarity error: {str(e)}")
            return 0.5

    async def calculate_stroke_similarity(self, image: np.ndarray, prompt: str) -> float:
        """Calculate stroke pattern and technique similarity"""
        try:
            # Convert to grayscale
            if len(image.shape) == 3:
                gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
            else:
                gray = image
            
            # Analyze stroke characteristics
            edges = cv2.Canny(gray, 30, 100)
            
            # Line detection for stroke analysis
            lines = cv2.HoughLinesP(edges, 1, np.pi/180, threshold=30, minLineLength=20, maxLineGap=5)
            
            stroke_score = 0.5  # Default neutral score
            
            if lines is not None:
                # Analyze line characteristics
                line_lengths = []
                line_angles = []
                
                for line in lines:
                    x1, y1, x2, y2 = line[0]
                    length = np.sqrt((x2-x1)**2 + (y2-y1)**2)
                    angle = np.arctan2(y2-y1, x2-x1)
                    
                    line_lengths.append(length)
                    line_angles.append(angle)
                
                if line_lengths:
                    # Analyze stroke consistency and technique
                    avg_length = np.mean(line_lengths)
                    length_variance = np.var(line_lengths)
                    
                    # Expected stroke characteristics for different prompts
                    expected_strokes = self.get_expected_stroke_patterns(prompt)
                    
                    # Score based on how well strokes match expectations
                    length_match = 1 - abs(avg_length - expected_strokes['avg_length']) / 100
                    consistency_score = 1 - min(length_variance / 1000, 1)
                    
                    stroke_score = (length_match + consistency_score) / 2
            
            return max(0, min(1, stroke_score))
            
        except Exception as e:
            logger.error(f"Stroke similarity error: {str(e)}")
            return 0.5

    def extract_dominant_colors(self, image: np.ndarray, k: int = 8) -> List[Tuple[int, int, int]]:
        """Extract dominant colors from image using k-means clustering"""
        try:
            # Reshape image to be a list of pixels
            if len(image.shape) == 3:
                pixels = image.reshape(-1, 3)
            else:
                # Convert grayscale to RGB
                pixels = cv2.cvtColor(image, cv2.COLOR_GRAY2RGB).reshape(-1, 3)
            
            # Remove white/near-white pixels (background)
            non_white_pixels = pixels[np.sum(pixels, axis=1) < 240 * 3]
            
            if len(non_white_pixels) < 10:
                return [(0, 0, 0)]  # Return black if mostly white
            
            # Use k-means to find dominant colors
            from sklearn.cluster import KMeans
            kmeans = KMeans(n_clusters=min(k, len(non_white_pixels)), random_state=42, n_init=10)
            kmeans.fit(non_white_pixels)
            
            # Get cluster centers as dominant colors
            colors = kmeans.cluster_centers_.astype(int)
            return [tuple(color) for color in colors]
            
        except Exception as e:
            logger.error(f"Color extraction error: {str(e)}")
            return [(0, 0, 0)]

    def hex_to_rgb(self, hex_color: str) -> Tuple[int, int, int]:
        """Convert hex color to RGB tuple"""
        hex_color = hex_color.lstrip('#')
        return tuple(int(hex_color[i:i+2], 16) for i in (0, 2, 4))

    def analyze_spatial_relationships(self, contours: List, prompt: str) -> float:
        """Analyze spatial relationships between drawing elements"""
        try:
            if len(contours) < 2:
                return 0.6
            
            # Sort contours by area (largest first)
            contours = sorted(contours, key=cv2.contourArea, reverse=True)[:5]  # Top 5 contours
            
            # Calculate centroids
            centroids = []
            for contour in contours:
                M = cv2.moments(contour)
                if M['m00'] != 0:
                    cx = int(M['m10'] / M['m00'])
                    cy = int(M['m01'] / M['m00'])
                    centroids.append((cx, cy))
            
            if len(centroids) < 2:
                return 0.6
            
            # Analyze expected spatial relationships for the prompt
            expected_layout = self.get_expected_spatial_layout(prompt)
            
            # Calculate layout similarity
            layout_score = self.compare_layouts(centroids, expected_layout)
            
            return layout_score
            
        except Exception as e:
            logger.error(f"Spatial relationship analysis error: {str(e)}")
            return 0.5

    def get_expected_stroke_patterns(self, prompt: str) -> Dict:
        """Get expected stroke patterns for different prompts"""
        stroke_patterns = {
            'house': {'avg_length': 40, 'consistency': 'high'},
            'car': {'avg_length': 35, 'consistency': 'medium'},
            'cat': {'avg_length': 25, 'consistency': 'medium'},
            'sun': {'avg_length': 30, 'consistency': 'high'},
            'tree': {'avg_length': 45, 'consistency': 'low'},
            'flower': {'avg_length': 20, 'consistency': 'medium'},
            'fish': {'avg_length': 30, 'consistency': 'medium'},
            'rocket': {'avg_length': 35, 'consistency': 'high'}
        }
        
        return stroke_patterns.get(prompt.lower(), {'avg_length': 30, 'consistency': 'medium'})

    def get_expected_spatial_layout(self, prompt: str) -> Dict:
        """Get expected spatial layout for different prompts"""
        layouts = {
            'house': {'main_element': 'center', 'secondary_elements': 'above_and_sides'},
            'car': {'main_element': 'center', 'secondary_elements': 'attached'},
            'cat': {'main_element': 'center', 'secondary_elements': 'attached'},
            'sun': {'main_element': 'center', 'secondary_elements': 'radiating'},
            'tree': {'main_element': 'bottom_center', 'secondary_elements': 'above'},
            'flower': {'main_element': 'center', 'secondary_elements': 'radiating'},
            'fish': {'main_element': 'center', 'secondary_elements': 'attached'},
            'rocket': {'main_element': 'center', 'secondary_elements': 'attached_and_below'}
        }
        
        return layouts.get(prompt.lower(), {'main_element': 'center', 'secondary_elements': 'attached'})

    def compare_layouts(self, detected_centroids: List, expected_layout: Dict) -> float:
        """Compare detected layout with expected layout"""
        try:
            if not detected_centroids:
                return 0.5
            
            # Simple layout analysis - can be made more sophisticated
            # For now, check if main element is roughly centered
            image_center = (150, 150)  # Assuming 300x300 image
            main_centroid = detected_centroids[0]  # Largest contour
            
            # Distance from center
            distance_from_center = np.sqrt(
                (main_centroid[0] - image_center[0])**2 + 
                (main_centroid[1] - image_center[1])**2
            )
            
            # Score based on how close to expected position
            max_distance = 100  # Maximum reasonable distance from center
            position_score = max(0, 1 - distance_from_center / max_distance)
            
            # Bonus for having multiple elements in reasonable positions
            if len(detected_centroids) > 1:
                position_score += 0.2
            
            return min(1.0, position_score)
            
        except Exception as e:
            logger.error(f"Layout comparison error: {str(e)}")
            return 0.5

    async def preload(self):
        """Preload the model for faster inference"""
        if not self.is_loaded:
            await self.initialize()
        
        # Warm up the model
        if self.model is not None:
            try:
                dummy_input = torch.randn(1, 512).to(self.device)
                with torch.no_grad():
                    _ = self.model(dummy_input)
                logger.info("Similarity scorer warmed up successfully")
            except Exception as e:
                logger.error(f"Model warmup failed: {str(e)}")

    def cleanup(self):
        """Cleanup resources"""
        if self.model is not None:
            del self.model
            self.model = None
        
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
        
        self.is_loaded = False
        logger.info("Similarity scorer cleaned up")
