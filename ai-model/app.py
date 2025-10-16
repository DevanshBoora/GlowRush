from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn
import numpy as np
import cv2
import base64
from PIL import Image
import io
import os
from typing import Optional, List
import logging
from datetime import datetime
import asyncio

# Import our AI models
from models.drawing_classifier import DrawingClassifier
from models.similarity_scorer import SimilarityScorer
from utils.image_processor import ImageProcessor
from utils.prompt_analyzer import PromptAnalyzer

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="GlowRush AI Service",
    description="AI-powered drawing evaluation and similarity scoring for GlowRush game",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize AI models
drawing_classifier = DrawingClassifier()
similarity_scorer = SimilarityScorer()
image_processor = ImageProcessor()
prompt_analyzer = PromptAnalyzer()

# Pydantic models for request/response
class DrawingEvaluationRequest(BaseModel):
    image: str  # Base64 encoded image
    prompt: str
    player_name: Optional[str] = None
    model: str = "drawing-similarity-v1"

class DrawingEvaluationResponse(BaseModel):
    similarity: float
    confidence: float
    feedback: str
    features_detected: List[str]
    processing_time: float
    model_used: str

class BatchEvaluationRequest(BaseModel):
    drawings: List[DrawingEvaluationRequest]

class HealthResponse(BaseModel):
    status: str
    timestamp: str
    models_loaded: bool
    version: str

@app.get("/", response_model=dict)
async def root():
    return {
        "message": "GlowRush AI Service",
        "version": "1.0.0",
        "status": "running",
        "endpoints": ["/evaluate", "/batch-evaluate", "/health", "/models"]
    }

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    return HealthResponse(
        status="healthy",
        timestamp=datetime.now().isoformat(),
        models_loaded=drawing_classifier.is_loaded and similarity_scorer.is_loaded,
        version="1.0.0"
    )

@app.post("/evaluate", response_model=DrawingEvaluationResponse)
async def evaluate_drawing(request: DrawingEvaluationRequest):
    """
    Evaluate a single drawing against a prompt
    """
    start_time = datetime.now()
    
    try:
        # Decode and process the image
        image_data = base64.b64decode(request.image)
        image = Image.open(io.BytesIO(image_data))
        
        # Convert to numpy array for processing
        image_array = np.array(image)
        
        # Preprocess the image
        processed_image = image_processor.preprocess(image_array)
        
        # Analyze the prompt to understand what we're looking for
        prompt_features = prompt_analyzer.analyze(request.prompt)
        
        # Classify the drawing to detect features
        detected_features = await drawing_classifier.classify(processed_image)
        
        # Calculate similarity score
        similarity_score = await similarity_scorer.calculate_similarity(
            processed_image, 
            request.prompt,
            detected_features,
            prompt_features
        )
        
        # Calculate confidence based on feature detection quality
        confidence = similarity_scorer.calculate_confidence(
            detected_features, 
            prompt_features
        )
        
        # Generate feedback
        feedback = generate_feedback(similarity_score, detected_features, request.prompt)
        
        processing_time = (datetime.now() - start_time).total_seconds()
        
        logger.info(f"Evaluated drawing for prompt '{request.prompt}': {similarity_score:.2f}% similarity")
        
        return DrawingEvaluationResponse(
            similarity=round(similarity_score, 2),
            confidence=round(confidence, 2),
            feedback=feedback,
            features_detected=detected_features,
            processing_time=round(processing_time, 3),
            model_used=request.model
        )
        
    except Exception as e:
        logger.error(f"Error evaluating drawing: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Evaluation failed: {str(e)}")

@app.post("/batch-evaluate")
async def batch_evaluate_drawings(request: BatchEvaluationRequest):
    """
    Evaluate multiple drawings in batch for efficiency
    """
    start_time = datetime.now()
    
    try:
        results = []
        
        # Process drawings in parallel for better performance
        tasks = []
        for drawing_request in request.drawings:
            task = evaluate_single_drawing_async(drawing_request)
            tasks.append(task)
        
        # Wait for all evaluations to complete
        evaluation_results = await asyncio.gather(*tasks, return_exceptions=True)
        
        for i, result in enumerate(evaluation_results):
            if isinstance(result, Exception):
                logger.error(f"Error evaluating drawing {i}: {str(result)}")
                results.append({
                    "error": str(result),
                    "similarity": 50.0,  # Default fallback score
                    "confidence": 0.1
                })
            else:
                results.append(result)
        
        processing_time = (datetime.now() - start_time).total_seconds()
        
        return {
            "results": results,
            "total_drawings": len(request.drawings),
            "processing_time": round(processing_time, 3),
            "average_time_per_drawing": round(processing_time / len(request.drawings), 3)
        }
        
    except Exception as e:
        logger.error(f"Error in batch evaluation: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Batch evaluation failed: {str(e)}")

async def evaluate_single_drawing_async(request: DrawingEvaluationRequest):
    """Helper function for async drawing evaluation"""
    try:
        # Decode and process the image
        image_data = base64.b64decode(request.image)
        image = Image.open(io.BytesIO(image_data))
        image_array = np.array(image)
        
        # Preprocess the image
        processed_image = image_processor.preprocess(image_array)
        
        # Analyze the prompt
        prompt_features = prompt_analyzer.analyze(request.prompt)
        
        # Classify the drawing
        detected_features = await drawing_classifier.classify(processed_image)
        
        # Calculate similarity
        similarity_score = await similarity_scorer.calculate_similarity(
            processed_image, 
            request.prompt,
            detected_features,
            prompt_features
        )
        
        # Calculate confidence
        confidence = similarity_scorer.calculate_confidence(detected_features, prompt_features)
        
        return {
            "similarity": round(similarity_score, 2),
            "confidence": round(confidence, 2),
            "features_detected": detected_features,
            "prompt": request.prompt
        }
        
    except Exception as e:
        raise Exception(f"Failed to evaluate drawing: {str(e)}")

@app.get("/models")
async def get_model_info():
    """Get information about loaded AI models"""
    return {
        "drawing_classifier": {
            "loaded": drawing_classifier.is_loaded,
            "model_type": drawing_classifier.model_type,
            "version": drawing_classifier.version,
            "supported_classes": drawing_classifier.get_supported_classes()
        },
        "similarity_scorer": {
            "loaded": similarity_scorer.is_loaded,
            "model_type": similarity_scorer.model_type,
            "version": similarity_scorer.version
        },
        "image_processor": {
            "supported_formats": image_processor.supported_formats,
            "max_image_size": image_processor.max_image_size
        }
    }

@app.post("/preload-models")
async def preload_models():
    """Preload AI models for faster inference"""
    try:
        await drawing_classifier.preload()
        await similarity_scorer.preload()
        
        return {
            "status": "success",
            "message": "Models preloaded successfully",
            "models_loaded": {
                "drawing_classifier": drawing_classifier.is_loaded,
                "similarity_scorer": similarity_scorer.is_loaded
            }
        }
    except Exception as e:
        logger.error(f"Error preloading models: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to preload models: {str(e)}")

def generate_feedback(similarity_score: float, detected_features: List[str], prompt: str) -> str:
    """Generate human-readable feedback based on evaluation results"""
    
    if similarity_score >= 85:
        feedback_templates = [
            f"Excellent representation of {prompt}! The AI detected clear {', '.join(detected_features[:2])}.",
            f"Outstanding work! Your {prompt} shows great attention to detail.",
            f"Perfect! The key features of {prompt} are beautifully captured.",
        ]
    elif similarity_score >= 70:
        feedback_templates = [
            f"Good job! The AI recognized this as {prompt} with {', '.join(detected_features[:2])} clearly visible.",
            f"Nice work on the {prompt}! Some features could be more defined.",
            f"Well done! Your {prompt} has good overall structure.",
        ]
    elif similarity_score >= 50:
        feedback_templates = [
            f"Decent attempt at {prompt}. Try emphasizing the key features more.",
            f"Getting there! Focus on the main characteristics of {prompt}.",
            f"Good effort! Consider adding more defining features of {prompt}.",
        ]
    else:
        feedback_templates = [
            f"Keep practicing! Think about what makes {prompt} unique and distinctive.",
            f"Try focusing on the most recognizable features of {prompt}.",
            f"Don't give up! Consider the basic shape and key elements of {prompt}.",
        ]
    
    import random
    return random.choice(feedback_templates)

# Startup event
@app.on_event("startup")
async def startup_event():
    """Initialize models on startup"""
    logger.info("Starting GlowRush AI Service...")
    
    try:
        # Initialize models
        await drawing_classifier.initialize()
        await similarity_scorer.initialize()
        
        logger.info("AI models initialized successfully")
        
    except Exception as e:
        logger.error(f"Failed to initialize AI models: {str(e)}")
        # Continue running with fallback scoring

# Shutdown event
@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    logger.info("Shutting down GlowRush AI Service...")
    
    # Cleanup models
    drawing_classifier.cleanup()
    similarity_scorer.cleanup()

if __name__ == "__main__":
    # Run the server
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
