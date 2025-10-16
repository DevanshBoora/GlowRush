import numpy as np
import cv2
import tensorflow as tf
from tensorflow import keras
import torch
import torchvision.transforms as transforms
from PIL import Image
import logging
from typing import List, Dict, Optional
import asyncio
import os

logger = logging.getLogger(__name__)

class DrawingClassifier:
    """
    AI model for classifying and detecting features in drawings
    """
    
    def __init__(self):
        self.is_loaded = False
        self.model = None
        self.model_type = "CNN-ResNet"
        self.version = "1.0.0"
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        
        # Predefined classes that our model can recognize
        self.classes = [
            'animal', 'cat', 'dog', 'bird', 'fish', 'elephant', 'lion', 'bear',
            'vehicle', 'car', 'bicycle', 'airplane', 'boat', 'train', 'bus',
            'object', 'house', 'tree', 'flower', 'sun', 'moon', 'star', 'heart',
            'food', 'apple', 'banana', 'pizza', 'cake', 'ice_cream',
            'shape', 'circle', 'square', 'triangle', 'rectangle',
            'body_part', 'eye', 'hand', 'face', 'smile',
            'nature', 'mountain', 'cloud', 'rainbow', 'fire', 'water'
        ]
        
        # Feature extraction patterns
        self.feature_patterns = {
            'circular_shapes': ['circle', 'sun', 'moon', 'eye', 'wheel'],
            'linear_elements': ['line', 'stick', 'branch', 'leg', 'arm'],
            'curved_lines': ['smile', 'rainbow', 'wave', 'snake'],
            'geometric_shapes': ['square', 'triangle', 'rectangle', 'diamond'],
            'organic_shapes': ['cloud', 'tree', 'flower', 'animal'],
            'symmetrical': ['face', 'butterfly', 'house', 'heart'],
            'detailed_features': ['eyes', 'wheels', 'windows', 'petals']
        }
        
        # Transform for preprocessing
        self.transform = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])

    async def initialize(self):
        """Initialize the classification model"""
        try:
            logger.info("Initializing drawing classifier...")
            
            # Try to load a pre-trained model if available
            model_path = "models/pretrained/drawing_classifier.pth"
            
            if os.path.exists(model_path):
                await self.load_pretrained_model(model_path)
            else:
                # Use a simplified CNN model for demo
                await self.create_demo_model()
            
            self.is_loaded = True
            logger.info(f"Drawing classifier initialized on {self.device}")
            
        except Exception as e:
            logger.error(f"Failed to initialize drawing classifier: {str(e)}")
            # Create a fallback rule-based classifier
            await self.create_fallback_classifier()

    async def load_pretrained_model(self, model_path: str):
        """Load a pre-trained PyTorch model"""
        try:
            # Load the model architecture and weights
            self.model = torch.load(model_path, map_location=self.device)
            self.model.eval()
            logger.info("Loaded pre-trained drawing classifier")
            
        except Exception as e:
            logger.error(f"Failed to load pre-trained model: {str(e)}")
            await self.create_demo_model()

    async def create_demo_model(self):
        """Create a simple demo model for classification"""
        try:
            # Use a pre-trained ResNet as base and adapt it
            import torchvision.models as models
            
            self.model = models.resnet18(pretrained=True)
            
            # Modify the final layer for our classes
            num_classes = len(self.classes)
            self.model.fc = torch.nn.Linear(self.model.fc.in_features, num_classes)
            
            # Move to device
            self.model = self.model.to(self.device)
            self.model.eval()
            
            logger.info("Created demo ResNet-based classifier")
            
        except Exception as e:
            logger.error(f"Failed to create demo model: {str(e)}")
            await self.create_fallback_classifier()

    async def create_fallback_classifier(self):
        """Create a rule-based fallback classifier"""
        self.model = None  # No neural network model
        self.model_type = "Rule-based"
        logger.info("Using rule-based fallback classifier")

    async def classify(self, image: np.ndarray) -> List[str]:
        """
        Classify the drawing and return detected features
        """
        try:
            if self.model is not None:
                return await self.neural_classify(image)
            else:
                return await self.rule_based_classify(image)
                
        except Exception as e:
            logger.error(f"Classification error: {str(e)}")
            return await self.fallback_classify(image)

    async def neural_classify(self, image: np.ndarray) -> List[str]:
        """Use neural network for classification"""
        try:
            # Convert numpy array to PIL Image
            if len(image.shape) == 3 and image.shape[2] == 4:  # RGBA
                image = cv2.cvtColor(image, cv2.COLOR_RGBA2RGB)
            elif len(image.shape) == 3 and image.shape[2] == 3:  # RGB
                pass  # Already in correct format
            else:  # Grayscale
                image = cv2.cvtColor(image, cv2.COLOR_GRAY2RGB)
            
            pil_image = Image.fromarray(image.astype(np.uint8))
            
            # Apply transforms
            input_tensor = self.transform(pil_image).unsqueeze(0).to(self.device)
            
            # Run inference
            with torch.no_grad():
                outputs = self.model(input_tensor)
                probabilities = torch.nn.functional.softmax(outputs, dim=1)
                
            # Get top predictions
            top_k = 5
            top_probs, top_indices = torch.topk(probabilities, top_k)
            
            detected_features = []
            for i in range(top_k):
                prob = top_probs[0][i].item()
                if prob > 0.1:  # Threshold for detection
                    class_name = self.classes[top_indices[0][i].item()]
                    detected_features.append(class_name)
            
            # Add geometric analysis
            geometric_features = await self.analyze_geometry(image)
            detected_features.extend(geometric_features)
            
            return list(set(detected_features))  # Remove duplicates
            
        except Exception as e:
            logger.error(f"Neural classification error: {str(e)}")
            return await self.rule_based_classify(image)

    async def rule_based_classify(self, image: np.ndarray) -> List[str]:
        """Rule-based classification using computer vision techniques"""
        try:
            detected_features = []
            
            # Convert to grayscale for analysis
            if len(image.shape) == 3:
                gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
            else:
                gray = image
            
            # Edge detection
            edges = cv2.Canny(gray, 50, 150)
            
            # Contour analysis
            contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            for contour in contours:
                area = cv2.contourArea(contour)
                if area < 100:  # Skip small contours
                    continue
                
                # Analyze contour properties
                perimeter = cv2.arcLength(contour, True)
                if perimeter == 0:
                    continue
                
                # Circularity
                circularity = 4 * np.pi * area / (perimeter * perimeter)
                if circularity > 0.7:
                    detected_features.append('circular_shape')
                
                # Convexity
                hull = cv2.convexHull(contour)
                hull_area = cv2.contourArea(hull)
                if hull_area > 0:
                    solidity = area / hull_area
                    if solidity > 0.9:
                        detected_features.append('solid_shape')
                
                # Aspect ratio
                x, y, w, h = cv2.boundingRect(contour)
                aspect_ratio = w / h if h > 0 else 0
                
                if 0.8 < aspect_ratio < 1.2:
                    detected_features.append('square_like')
                elif aspect_ratio > 2:
                    detected_features.append('elongated_horizontal')
                elif aspect_ratio < 0.5:
                    detected_features.append('elongated_vertical')
            
            # Line detection
            lines = cv2.HoughLinesP(edges, 1, np.pi/180, threshold=50, minLineLength=30, maxLineGap=10)
            if lines is not None and len(lines) > 5:
                detected_features.append('linear_elements')
            
            # Corner detection
            corners = cv2.goodFeaturesToTrack(gray, 100, 0.01, 10)
            if corners is not None and len(corners) > 10:
                detected_features.append('detailed_features')
            
            # Symmetry analysis
            height, width = gray.shape
            left_half = gray[:, :width//2]
            right_half = gray[:, width//2:]
            right_half_flipped = cv2.flip(right_half, 1)
            
            if right_half_flipped.shape == left_half.shape:
                diff = cv2.absdiff(left_half, right_half_flipped)
                symmetry_score = 1 - (np.mean(diff) / 255)
                if symmetry_score > 0.7:
                    detected_features.append('symmetrical')
            
            return detected_features
            
        except Exception as e:
            logger.error(f"Rule-based classification error: {str(e)}")
            return await self.fallback_classify(image)

    async def analyze_geometry(self, image: np.ndarray) -> List[str]:
        """Analyze geometric properties of the drawing"""
        try:
            features = []
            
            # Convert to grayscale
            if len(image.shape) == 3:
                gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
            else:
                gray = image
            
            # Detect circles using HoughCircles
            circles = cv2.HoughCircles(
                gray, cv2.HOUGH_GRADIENT, 1, 20,
                param1=50, param2=30, minRadius=10, maxRadius=100
            )
            
            if circles is not None:
                features.append('circular_shapes')
            
            # Detect straight lines
            edges = cv2.Canny(gray, 50, 150)
            lines = cv2.HoughLinesP(edges, 1, np.pi/180, threshold=50, minLineLength=30, maxLineGap=10)
            
            if lines is not None:
                if len(lines) > 10:
                    features.append('many_lines')
                elif len(lines) > 3:
                    features.append('some_lines')
            
            return features
            
        except Exception as e:
            logger.error(f"Geometry analysis error: {str(e)}")
            return []

    async def fallback_classify(self, image: np.ndarray) -> List[str]:
        """Minimal fallback classification"""
        try:
            # Very basic analysis
            if len(image.shape) == 3:
                gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
            else:
                gray = image
            
            # Check if image has content
            non_zero_pixels = np.count_nonzero(gray)
            total_pixels = gray.shape[0] * gray.shape[1]
            
            if non_zero_pixels / total_pixels > 0.1:
                return ['drawing_detected', 'has_content']
            else:
                return ['minimal_content']
                
        except Exception as e:
            logger.error(f"Fallback classification error: {str(e)}")
            return ['unknown']

    async def preload(self):
        """Preload the model for faster inference"""
        if not self.is_loaded:
            await self.initialize()
        
        # Warm up the model with a dummy input
        if self.model is not None:
            try:
                dummy_input = torch.randn(1, 3, 224, 224).to(self.device)
                with torch.no_grad():
                    _ = self.model(dummy_input)
                logger.info("Model warmed up successfully")
            except Exception as e:
                logger.error(f"Model warmup failed: {str(e)}")

    def get_supported_classes(self) -> List[str]:
        """Get list of classes the model can recognize"""
        return self.classes.copy()

    def cleanup(self):
        """Cleanup resources"""
        if self.model is not None:
            del self.model
            self.model = None
        
        # Clear CUDA cache if using GPU
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
        
        self.is_loaded = False
        logger.info("Drawing classifier cleaned up")
