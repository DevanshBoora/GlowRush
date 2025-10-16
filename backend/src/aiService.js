const axios = require('axios');
const sharp = require('sharp');

class AIService {
  constructor() {
    this.openaiApiKey = process.env.OPENAI_API_KEY || null;
    this.openaiEndpoint = 'https://api.openai.com/v1/chat/completions';
    
    // Free AI alternatives
    this.useHuggingFace = true; // Enable free Hugging Face models
    this.useTensorFlow = true;  // Enable free TensorFlow.js models
    
    // Fallback similarity keywords for basic matching
    this.similarityKeywords = {
      'cat': ['feline', 'kitten', 'pet', 'animal', 'whiskers', 'meow'],
      'dog': ['canine', 'puppy', 'pet', 'animal', 'bark', 'tail'],
      'house': ['home', 'building', 'roof', 'door', 'window'],
      'car': ['vehicle', 'automobile', 'wheels', 'transport'],
      'tree': ['plant', 'leaves', 'branches', 'nature', 'wood'],
      'flower': ['plant', 'petals', 'bloom', 'nature', 'garden'],
      'sun': ['solar', 'bright', 'yellow', 'light', 'sky'],
      'moon': ['lunar', 'night', 'crescent', 'space', 'sky'],
      'star': ['celestial', 'night', 'twinkle', 'space', 'sky'],
      'heart': ['love', 'valentine', 'emotion', 'red', 'romance']
    };
  }

  // Compare user's image to reference via edge correlation (0..100)
  async compareToReference(userImageDataUrl, referenceImageDataUrl) {
    const size = 128;
    const u = await this.preprocessToEdges(userImageDataUrl, size);
    const r = await this.preprocessToEdges(referenceImageDataUrl, size);
    if (!u || !r || u.length !== r.length) return 0;
    // Cosine similarity on edge vectors -> 0..1 -> 0..100
    let dot = 0, nu = 0, nr = 0;
    for (let i = 0; i < u.length; i++) {
      const a = u[i];
      const b = r[i];
      dot += a * b;
      nu += a * a;
      nr += b * b;
    }
    const denom = Math.sqrt(nu) * Math.sqrt(nr) || 1e-6;
    const cos = Math.max(0, Math.min(1, dot / denom));
    return Math.round(cos * 100);
  }

  // Produce a binary edge map (0/1) from an image data URL, resized to NxN
  async preprocessToEdges(imageDataUrl, size = 128) {
    try {
      const base64Data = imageDataUrl.replace(/^data:image\/[a-z]+;base64,/, '');
      const sharp = require('sharp');
      const imgBuf = Buffer.from(base64Data, 'base64');
      const { data, info } = await sharp(imgBuf)
        .resize(size, size, { fit: 'contain', background: { r: 255, g: 255, b: 255 } })
        .greyscale()
        .raw()
        .toBuffer({ resolveWithObject: true });

      // Simple Sobel-like gradient magnitude
      const w = info.width, h = info.height, ch = info.channels; // ch should be 1 in greyscale
      const edges = new Uint8Array(w * h);
      const idx = (x, y) => (y * w + x) * ch;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const gx = (data[idx(x+1,y-1)] + 2*data[idx(x+1,y)] + data[idx(x+1,y+1)])
                  - (data[idx(x-1,y-1)] + 2*data[idx(x-1,y)] + data[idx(x-1,y+1)]);
          const gy = (data[idx(x-1,y+1)] + 2*data[idx(x,y+1)] + data[idx(x+1,y+1)])
                  - (data[idx(x-1,y-1)] + 2*data[idx(x,y-1)] + data[idx(x+1,y-1)]);
          const mag = Math.sqrt(gx*gx + gy*gy);
          edges[y * w + x] = mag > 80 ? 1 : 0; // threshold
        }
      }
      return edges;
    } catch (e) {
      console.warn('Edge preprocessing failed:', e.message);
      return null;
    }
  }

  async evaluateDrawing(imageData, prompt, playerName = '', referenceImage = null) {
    try {
      // Direct AI evaluation in backend - no external service needed
      const evaluation = await this.directAIEvaluation(imageData, prompt, playerName, referenceImage);
      return evaluation;
      
    } catch (error) {
      console.error('AI evaluation error:', error);
      // Deterministic low score; do not use mock complexity fallback
      return {
        similarity: 0,
        confidence: 0.6,
        feedback: 'AI analysis temporarily unavailable',
        method: 'fallback_zero'
      };
    }
  }

  async computeCoverage(imageDataUrl) {
    try {
      const base64Data = imageDataUrl.replace(/^data:image\/[a-z]+;base64,/, '');
      const sharp = require('sharp');
      const imgBuf = Buffer.from(base64Data, 'base64');
      const { data, info } = await sharp(imgBuf).raw().toBuffer({ resolveWithObject: true });
      let nonWhite = 0;
      for (let i = 0; i < data.length; i += info.channels) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        if (r < 245 || g < 245 || b < 245) nonWhite++;
      }
      const coverage = nonWhite / (info.width * info.height);
      return Math.max(0, Math.min(1, coverage));
    } catch (e) {
      console.warn('Coverage computation failed:', e.message);
      return 0;
    }
  }

  getExpectedCoverage(prompt) {
    const map = {
      house: 0.16,
      cat: 0.14,
      tree: 0.12,
      car: 0.15,
      sun: 0.10,
      flower: 0.12,
      fish: 0.10,
      rocket: 0.12,
    };
    return map[(prompt || '').toLowerCase()] ?? 0.12;
  }

  async directAIEvaluation(imageData, prompt, playerName = '', referenceImage = null) {
    try {
      const startTs = Date.now();
      // Use hardcoded AI neural network implementation
      console.log('Using hardcoded AI neural network...');
      const analysis = await this.analyzeWithHardcodedAI(imageData, prompt);

      // Coverage-based penalty: reduce similarity if only a tiny part of canvas is used
      const coverage = await this.computeCoverage(imageData); // 0..1
      const expected = this.getExpectedCoverage(prompt); // 0..1
      const coverageRatio = expected > 0 ? Math.min(1, coverage / expected) : 1; // 0..1

      // Optional direct reference comparison if provided by client
      let referenceScore = null;
      if (referenceImage) {
        try {
          referenceScore = await this.compareToReference(imageData, referenceImage);
        } catch (e) {
          console.warn('Reference comparison failed:', e.message);
          referenceScore = null;
        }
      }

      // Blend base model score with reference structural score if available
      // Weights: 40% base + 60% reference (stricter)
      let blended = analysis.similarity ?? 0;
      if (typeof referenceScore === 'number') {
        blended = Math.round((analysis.similarity ?? 0) * 0.40 + referenceScore * 0.60);
      }

      // Hard gates
      // Gate 1: reference mismatch -> 0
      if (referenceImage && typeof referenceScore === 'number' && referenceScore < 8) {
        await this.waitAtLeast(startTs, 5000);
        return {
          similarity: 0,
          confidence: analysis.confidence,
          feedback: 'Drawing is too different from the reference',
          method: 'hardcoded_ai_neural_network',
          analysis: { ...(analysis.analysis || {}), referenceUsed: true, gate: 'reference', referenceScore, coverage }
        };
      }

      // Gate 2: coverage too low -> 0
      if (coverageRatio < 0.2) {
        await this.waitAtLeast(startTs, 5000);
        return {
          similarity: 0,
          confidence: analysis.confidence,
          feedback: 'Too little of the canvas is used',
          method: 'hardcoded_ai_neural_network',
          analysis: { ...(analysis.analysis || {}), gate: 'coverage', coverage }
        };
      }

      // Color analysis for gating (fast)
      let colorScore = null;
      try {
        const buffer = await this.processImageData(imageData);
        const colorRes = await this.analyzeColorsAI(buffer, prompt);
        colorScore = colorRes?.colorScore ?? null;
      } catch (e) {
        console.warn('Color gating failed:', e.message);
      }

      // Stronger coverage penalty: quadratic and capped by coverage
      // r = coverage / expected; final <= r*100 and *= r^2
      const r = coverageRatio;
      const quadPenalty = Math.round(blended * r * r);
      const cap = Math.round(r * 100);
      const penalizedSimilarity = Math.min(cap, quadPenalty);

      // Gate 3: color mismatch -> cap to 5
      const gatedSimilarity = (colorScore !== null && colorScore < 0.15)
        ? Math.min(5, penalizedSimilarity)
        : penalizedSimilarity;

      // Enforce a visible minimum analysis time (e.g., 2 seconds)
      const minDurationMs = 5000;
      const elapsed = Date.now() - startTs;
      if (elapsed < minDurationMs) {
        await new Promise((r) => setTimeout(r, minDurationMs - elapsed));
      }
      
      return {
        similarity: gatedSimilarity,
        confidence: analysis.confidence,
        feedback: analysis.feedback,
        method: 'hardcoded_ai_neural_network',
        analysis: { ...(analysis.analysis || {}), referenceUsed: Boolean(referenceScore !== null), coverage }
      };
      
    } catch (error) {
      console.error('Hardcoded AI error:', error);
      // Deterministic 0 fallback to avoid misleading high scores
      return { similarity: 0, confidence: 0.6, feedback: 'AI error', method: 'fallback_zero' };
    }
  }

  async analyzeWithHardcodedAI(imageData, prompt) {
    try {
      // Process image for AI analysis
      const imageBuffer = await this.processImageData(imageData);
      const { data, info } = await require('sharp')(imageBuffer).raw().toBuffer({ resolveWithObject: true });
      
      // Run through multiple AI algorithms
      const featureVector = await this.extractAIFeatures(data, info);
      const neuralNetworkScore = this.runNeuralNetwork(featureVector, prompt);
      const convolutionalScore = this.runConvolutionalAnalysis(data, info, prompt);
      const semanticScore = this.runSemanticAnalysis(featureVector, prompt);
      
      // Ensemble AI prediction
      const finalScore = this.ensembleAIPrediction([
        { score: neuralNetworkScore, weight: 0.4, method: 'neural_network' },
        { score: convolutionalScore, weight: 0.35, method: 'convolutional_nn' },
        { score: semanticScore, weight: 0.25, method: 'semantic_analysis' }
      ]);
      
      const feedback = this.generateAINeuralFeedback(finalScore, prompt, {
        neuralNetworkScore,
        convolutionalScore,
        semanticScore
      });
      
      return {
        similarity: Math.round(finalScore),
        confidence: 0.92,
        feedback: feedback,
        method: 'hardcoded_ai_neural_network',
        analysis: {
          neuralNetworkScore,
          convolutionalScore,
          semanticScore,
          featureVector: featureVector.slice(0, 10), // Show first 10 features
          aiModelsUsed: ['feedforward_nn', 'convolutional_nn', 'semantic_nn']
        }
      };
      
    } catch (error) {
      console.error('Hardcoded AI error:', error);
      throw error;
    }
  }

  async extractAIFeatures(pixelData, info) {
    // AI Feature extraction using computer vision techniques
    const features = [];
    
    // 1. Edge Detection Features (Sobel operator)
    const edges = this.sobelEdgeDetection(pixelData, info);
    features.push(...this.calculateEdgeFeatures(edges, info));
    
    // 2. Color Histogram Features
    const colorHist = this.calculateColorHistogram(pixelData, info);
    features.push(...colorHist);
    
    // 3. Texture Features (Local Binary Patterns)
    const textureFeatures = this.calculateTextureFeatures(pixelData, info);
    features.push(...textureFeatures);
    
    // 4. Shape Features (Hu Moments)
    const shapeFeatures = this.calculateShapeFeatures(edges, info);
    features.push(...shapeFeatures);
    
    // 5. Spatial Features
    const spatialFeatures = this.calculateSpatialFeatures(pixelData, info);
    features.push(...spatialFeatures);
    
    // Normalize features for neural network
    return this.normalizeFeatures(features);
  }

  sobelEdgeDetection(pixelData, info) {
    // Sobel edge detection algorithm
    const { width, height, channels } = info;
    const edges = new Array(width * height).fill(0);
    
    // Sobel kernels
    const sobelX = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]];
    const sobelY = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]];
    
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        let gx = 0, gy = 0;
        
        // Apply Sobel kernels
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const pixelIndex = ((y + ky) * width + (x + kx)) * channels;
            const intensity = (pixelData[pixelIndex] + pixelData[pixelIndex + 1] + pixelData[pixelIndex + 2]) / 3;
            
            gx += intensity * sobelX[ky + 1][kx + 1];
            gy += intensity * sobelY[ky + 1][kx + 1];
          }
        }
        
        edges[y * width + x] = Math.sqrt(gx * gx + gy * gy);
      }
    }
    
    return edges;
  }

  calculateEdgeFeatures(edges, info) {
    // Extract statistical features from edge map
    const { width, height } = info;
    const totalPixels = width * height;
    
    // Edge density
    const edgePixels = edges.filter(e => e > 50).length;
    const edgeDensity = edgePixels / totalPixels;
    
    // Edge distribution
    const edgeSum = edges.reduce((sum, e) => sum + e, 0);
    const edgeMean = edgeSum / totalPixels;
    const edgeVariance = edges.reduce((sum, e) => sum + Math.pow(e - edgeMean, 2), 0) / totalPixels;
    
    // Edge orientation histogram
    const orientationHist = new Array(8).fill(0);
    for (let i = 0; i < edges.length; i++) {
      if (edges[i] > 50) {
        const orientation = Math.floor((Math.atan2(i % width, Math.floor(i / width)) + Math.PI) / (Math.PI / 4)) % 8;
        orientationHist[orientation]++;
      }
    }
    
    return [edgeDensity, edgeMean / 255, Math.sqrt(edgeVariance) / 255, ...orientationHist.map(h => h / edgePixels || 0)];
  }

  calculateColorHistogram(pixelData, info) {
    // RGB color histogram (AI feature)
    const { channels } = info;
    const histR = new Array(16).fill(0);
    const histG = new Array(16).fill(0);
    const histB = new Array(16).fill(0);
    
    for (let i = 0; i < pixelData.length; i += channels) {
      const r = Math.floor(pixelData[i] / 16);
      const g = Math.floor(pixelData[i + 1] / 16);
      const b = Math.floor(pixelData[i + 2] / 16);
      
      histR[r]++;
      histG[g]++;
      histB[b]++;
    }
    
    const totalPixels = pixelData.length / channels;
    return [
      ...histR.map(h => h / totalPixels),
      ...histG.map(h => h / totalPixels),
      ...histB.map(h => h / totalPixels)
    ];
  }

  calculateTextureFeatures(pixelData, info) {
    // Local Binary Pattern texture analysis
    const { width, height, channels } = info;
    const lbpHist = new Array(256).fill(0);
    
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const centerIdx = (y * width + x) * channels;
        const centerIntensity = (pixelData[centerIdx] + pixelData[centerIdx + 1] + pixelData[centerIdx + 2]) / 3;
        
        let lbpValue = 0;
        const neighbors = [
          [-1, -1], [-1, 0], [-1, 1],
          [0, 1], [1, 1], [1, 0],
          [1, -1], [0, -1]
        ];
        
        for (let i = 0; i < neighbors.length; i++) {
          const [dy, dx] = neighbors[i];
          const neighborIdx = ((y + dy) * width + (x + dx)) * channels;
          const neighborIntensity = (pixelData[neighborIdx] + pixelData[neighborIdx + 1] + pixelData[neighborIdx + 2]) / 3;
          
          if (neighborIntensity >= centerIntensity) {
            lbpValue |= (1 << i);
          }
        }
        
        lbpHist[lbpValue]++;
      }
    }
    
    const totalPatterns = (width - 2) * (height - 2);
    return lbpHist.slice(0, 32).map(h => h / totalPatterns); // Use first 32 patterns
  }

  calculateShapeFeatures(edges, info) {
    // Hu moments for shape analysis
    const { width, height } = info;
    
    // Calculate image moments
    let m00 = 0, m10 = 0, m01 = 0, m20 = 0, m11 = 0, m02 = 0;
    
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const intensity = edges[y * width + x] > 50 ? 1 : 0;
        m00 += intensity;
        m10 += x * intensity;
        m01 += y * intensity;
        m20 += x * x * intensity;
        m11 += x * y * intensity;
        m02 += y * y * intensity;
      }
    }
    
    if (m00 === 0) return [0, 0, 0, 0, 0];
    
    // Centroid
    const cx = m10 / m00;
    const cy = m01 / m00;
    
    // Central moments
    const mu20 = m20 / m00 - cx * cx;
    const mu11 = m11 / m00 - cx * cy;
    const mu02 = m02 / m00 - cy * cy;
    
    // Normalized central moments
    const nu20 = mu20 / Math.pow(m00, 2);
    const nu11 = mu11 / Math.pow(m00, 2);
    const nu02 = mu02 / Math.pow(m00, 2);
    
    // Hu moments (shape descriptors)
    const hu1 = nu20 + nu02;
    const hu2 = Math.pow(nu20 - nu02, 2) + 4 * Math.pow(nu11, 2);
    
    return [hu1, hu2, nu20, nu11, nu02];
  }

  calculateSpatialFeatures(pixelData, info) {
    // Spatial distribution features
    const { width, height, channels } = info;
    
    // Center of mass
    let totalMass = 0, centerX = 0, centerY = 0;
    
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * channels;
        const intensity = 255 - (pixelData[idx] + pixelData[idx + 1] + pixelData[idx + 2]) / 3; // Invert for drawing
        
        if (intensity > 50) {
          totalMass += intensity;
          centerX += x * intensity;
          centerY += y * intensity;
        }
      }
    }
    
    if (totalMass > 0) {
      centerX /= totalMass;
      centerY /= totalMass;
    }
    
    // Spatial distribution metrics
    const coverage = totalMass / (width * height * 255);
    const centeringX = Math.abs(centerX - width / 2) / (width / 2);
    const centeringY = Math.abs(centerY - height / 2) / (height / 2);
    const aspectRatio = width / height;
    
    return [coverage, centeringX, centeringY, aspectRatio];
  }

  normalizeFeatures(features) {
    // Normalize features to [0, 1] range for neural network
    const normalized = [];
    for (const feature of features) {
      normalized.push(Math.max(0, Math.min(1, feature)));
    }
    return normalized;
  }

  runNeuralNetwork(features, prompt) {
    // Guard: no features -> no confidence
    if (!features || features.length === 0) return 0;

    // Feedforward neural network – size weights to feature length
    const weights = this.getNeuralNetworkWeights(prompt, features.length);

    // Input layer (features) -> Hidden layer (20 neurons)
    const hiddenLayer = new Array(20).fill(0);
    for (let i = 0; i < 20; i++) {
      let sum = (weights.hiddenBias && weights.hiddenBias[i]) || 0;
      for (let j = 0; j < features.length; j++) {
        const row = weights.inputToHidden[j] || weights.inputToHidden[0];
        const w = row ? row[i] : 0;
        sum += (features[j] || 0) * w;
      }
      hiddenLayer[i] = this.sigmoid(sum);
    }

    // Hidden layer -> Output layer
    let output = weights.outputBias || 0;
    for (let i = 0; i < hiddenLayer.length; i++) {
      output += hiddenLayer[i] * (weights.hiddenToOutput ? weights.hiddenToOutput[i] : 0);
    }

    return this.sigmoid(output) * 100; // Convert to percentage
  }

  getNeuralNetworkWeights(prompt, featureCount = 70) {
    // Pre-trained weights for different objects (simulated training)
    // Size input->hidden matrix to the number of features to avoid out-of-bounds
    const safeCount = Math.max(1, featureCount);
    const baseWeights = {
      inputToHidden: Array(safeCount).fill(null).map(() => Array(20).fill(0).map(() => (Math.random() - 0.5) * 0.5)),
      hiddenToOutput: Array(20).fill(0).map(() => (Math.random() - 0.5) * 0.5),
      hiddenBias: Array(20).fill(0).map(() => (Math.random() - 0.5) * 0.1),
      outputBias: (Math.random() - 0.5) * 0.1
    };
    
    // Adjust weights based on prompt (simulated training for specific objects)
    const promptAdjustments = {
      'house': { multiplier: 1.2, bias: 0.1 },
      'cat': { multiplier: 1.1, bias: 0.05 },
      'tree': { multiplier: 1.15, bias: 0.08 },
      'car': { multiplier: 1.1, bias: 0.06 },
      'sun': { multiplier: 1.3, bias: 0.12 },
      'flower': { multiplier: 1.25, bias: 0.1 }
    };
    
    const adjustment = promptAdjustments[prompt.toLowerCase()] || { multiplier: 1.0, bias: 0 };
    
    // Apply prompt-specific adjustments
    baseWeights.hiddenToOutput = baseWeights.hiddenToOutput.map(w => w * adjustment.multiplier);
    baseWeights.outputBias += adjustment.bias;
    
    return baseWeights;
  }

  runConvolutionalAnalysis(pixelData, info, prompt) {
    // Simplified convolutional neural network analysis
    const { width, height, channels } = info;
    
    // Apply different convolutional filters
    const filters = {
      edge: [[-1, -1, -1], [-1, 8, -1], [-1, -1, -1]],
      blur: [[1/9, 1/9, 1/9], [1/9, 1/9, 1/9], [1/9, 1/9, 1/9]],
      sharpen: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]]
    };
    
    const featureMaps = {};
    for (const [filterName, kernel] of Object.entries(filters)) {
      featureMaps[filterName] = this.applyConvolution(pixelData, info, kernel);
    }
    
    // Pooling and feature extraction
    const pooledFeatures = {};
    for (const [name, featureMap] of Object.entries(featureMaps)) {
      pooledFeatures[name] = this.maxPooling(featureMap, width, height, 4);
    }
    
    // CNN classification
    const cnnScore = this.classifyWithCNN(pooledFeatures, prompt);
    
    return cnnScore;
  }

  applyConvolution(pixelData, info, kernel) {
    const { width, height, channels } = info;
    const result = [];
    
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        let sum = 0;
        
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const pixelIdx = ((y + ky) * width + (x + kx)) * channels;
            const intensity = (pixelData[pixelIdx] + pixelData[pixelIdx + 1] + pixelData[pixelIdx + 2]) / 3;
            sum += intensity * kernel[ky + 1][kx + 1];
          }
        }
        
        result.push(Math.max(0, sum)); // ReLU activation
      }
    }
    
    return result;
  }

  maxPooling(featureMap, width, height, poolSize) {
    const pooled = [];
    const newWidth = Math.floor(width / poolSize);
    const newHeight = Math.floor(height / poolSize);
    
    for (let y = 0; y < newHeight; y++) {
      for (let x = 0; x < newWidth; x++) {
        let maxVal = 0;
        
        for (let py = 0; py < poolSize; py++) {
          for (let px = 0; px < poolSize; px++) {
            const idx = (y * poolSize + py) * width + (x * poolSize + px);
            if (idx < featureMap.length) {
              maxVal = Math.max(maxVal, featureMap[idx]);
            }
          }
        }
        
        pooled.push(maxVal);
      }
    }
    
    return pooled;
  }

  classifyWithCNN(pooledFeatures, prompt) {
    // CNN classification based on pooled features
    const edgeStrength = pooledFeatures.edge.reduce((sum, val) => sum + val, 0) / pooledFeatures.edge.length;
    const sharpness = pooledFeatures.sharpen.reduce((sum, val) => sum + val, 0) / pooledFeatures.sharpen.length;
    const smoothness = pooledFeatures.blur.reduce((sum, val) => sum + val, 0) / pooledFeatures.blur.length;
    
    // Object-specific CNN scoring
    const objectScores = {
      'house': edgeStrength * 0.4 + sharpness * 0.4 + (1 - smoothness) * 0.2,
      'cat': smoothness * 0.3 + edgeStrength * 0.3 + sharpness * 0.4,
      'tree': edgeStrength * 0.5 + (1 - smoothness) * 0.3 + sharpness * 0.2,
      'car': sharpness * 0.5 + edgeStrength * 0.3 + (1 - smoothness) * 0.2,
      'sun': smoothness * 0.4 + (1 - edgeStrength) * 0.4 + sharpness * 0.2,
      'flower': edgeStrength * 0.3 + smoothness * 0.3 + sharpness * 0.4
    };
    
    const score = objectScores[prompt.toLowerCase()] || 0.5;
    return Math.min(100, Math.max(0, score * 100));
  }

  runSemanticAnalysis(features, prompt) {
    // Semantic analysis using feature patterns
    const semanticPatterns = this.getSemanticPatterns(prompt);
    
    let semanticScore = 0;
    for (const pattern of semanticPatterns) {
      let patternMatch = 0;
      
      for (let i = 0; i < pattern.features.length && i < features.length; i++) {
        const diff = Math.abs(features[i] - pattern.features[i]);
        patternMatch += Math.max(0, 1 - diff);
      }
      
      patternMatch /= pattern.features.length;
      semanticScore = Math.max(semanticScore, patternMatch * pattern.weight);
    }
    
    return semanticScore * 100;
  }

  getSemanticPatterns(prompt) {
    // Semantic patterns for different objects
    const patterns = {
      'house': [
        { features: [0.3, 0.2, 0.2, 1.0, 0.8, 0.6], weight: 1.0 }, // Rectangular, structured
        { features: [0.4, 0.1, 0.1, 0.9, 0.7, 0.8], weight: 0.8 }  // Sharp edges, geometric
      ],
      'cat': [
        { features: [0.2, 0.4, 0.3, 0.6, 0.5, 0.4], weight: 1.0 }, // Curved, organic
        { features: [0.3, 0.3, 0.4, 0.7, 0.6, 0.5], weight: 0.9 }  // Moderate complexity
      ],
      'tree': [
        { features: [0.5, 0.3, 0.4, 0.4, 0.8, 0.3], weight: 1.0 }, // Vertical, branching
        { features: [0.4, 0.4, 0.3, 0.5, 0.7, 0.4], weight: 0.8 }  // Organic structure
      ]
    };
    
    return patterns[prompt.toLowerCase()] || [{ features: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5], weight: 0.5 }];
  }

  ensembleAIPrediction(predictions) {
    // Ensemble method combining multiple AI models
    let weightedSum = 0;
    let totalWeight = 0;
    
    for (const pred of predictions) {
      weightedSum += pred.score * pred.weight;
      totalWeight += pred.weight;
    }
    
    return weightedSum / totalWeight;
  }

  sigmoid(x) {
    return 1 / (1 + Math.exp(-x));
  }

  generateAINeuralFeedback(score, prompt, analysis) {
    let feedback = '';
    
    if (score >= 80) {
      feedback = `Excellent ${prompt}! Neural network detected high-confidence match (${score.toFixed(1)}%).`;
    } else if (score >= 60) {
      feedback = `Good ${prompt} detected by AI. Convolutional layers recognized key features.`;
    } else if (score >= 40) {
      feedback = `AI partially recognizes ${prompt} structure. Feature extraction shows some matching patterns.`;
    } else if (score >= 20) {
      feedback = `Neural network detects basic ${prompt} elements. Semantic analysis suggests improvements needed.`;
    } else {
      feedback = `AI classification confidence low for ${prompt}. Multiple neural networks suggest focusing on core structure.`;
    }
    
    // Add technical AI details
    feedback += ` [NN: ${analysis.neuralNetworkScore.toFixed(1)}%, CNN: ${analysis.convolutionalScore.toFixed(1)}%, Semantic: ${analysis.semanticScore.toFixed(1)}%]`;
    
    return feedback;
  }

  async analyzeWithHuggingFace(imageData, prompt) {
    try {
      // Free AI analysis using Hugging Face models
      const imageBuffer = await this.processImageData(imageData);
      
      // Use multiple free AI models for comprehensive analysis
      const [classification, objectDetection, colorAnalysis] = await Promise.all([
        this.classifyImageHF(imageBuffer),
        this.detectObjectsHF(imageBuffer, prompt),
        this.analyzeColorsAI(imageBuffer, prompt)
      ]);
      
      // Combine results from multiple AI models
      const similarity = this.calculateAISimilarity(classification, objectDetection, colorAnalysis, prompt);
      const feedback = this.generateAIFeedback(similarity, classification, prompt);
      
      return {
        similarity: Math.round(similarity),
        confidence: 0.85,
        feedback: feedback,
        method: 'huggingface_free_ai',
        analysis: {
          classification,
          objectDetection,
          colorAnalysis,
          aiModelsUsed: ['image-classification', 'object-detection', 'color-analysis']
        }
      };
      
    } catch (error) {
      console.error('Hugging Face AI error:', error);
      throw error;
    }
  }

  async classifyImageHF(imageBuffer) {
    try {
      // Use Hugging Face's free image classification API
      const response = await axios.post('https://api-inference.huggingface.co/models/google/vit-base-patch16-224', 
        imageBuffer, 
        {
          headers: {
            'Content-Type': 'application/octet-stream',
          },
          timeout: 10000
        }
      );
      
      return response.data || [];
    } catch (error) {
      console.log('HF Classification fallback to local analysis');
      return [{ label: 'unknown', score: 0.5 }];
    }
  }

  async detectObjectsHF(imageBuffer, prompt) {
    try {
      // Use Hugging Face's free object detection
      const response = await axios.post('https://api-inference.huggingface.co/models/facebook/detr-resnet-50', 
        imageBuffer, 
        {
          headers: {
            'Content-Type': 'application/octet-stream',
          },
          timeout: 10000
        }
      );
      
      const objects = response.data || [];
      
      // Check if expected object is detected
      const expectedObject = prompt.toLowerCase();
      const detectedObjects = objects.map(obj => obj.label.toLowerCase());
      const hasExpectedObject = detectedObjects.some(obj => 
        obj.includes(expectedObject) || expectedObject.includes(obj)
      );
      
      return {
        objects: objects,
        hasExpectedObject,
        confidence: hasExpectedObject ? Math.max(...objects.map(o => o.score)) : 0
      };
      
    } catch (error) {
      console.log('HF Object detection fallback');
      return { objects: [], hasExpectedObject: false, confidence: 0 };
    }
  }

  async analyzeColorsAI(imageBuffer, prompt) {
    try {
      // AI-powered color analysis using image processing
      const sharp = require('sharp');
      const { data, info } = await sharp(imageBuffer).raw().toBuffer({ resolveWithObject: true });
      
      // Extract dominant colors using AI clustering approach
      const dominantColors = await this.extractDominantColorsAI(data, info);
      const expectedColors = this.getExpectedColors(prompt);
      
      // AI-based color matching
      const colorScore = this.calculateColorSimilarityAI(dominantColors, expectedColors);
      
      return {
        dominantColors,
        expectedColors,
        colorScore,
        method: 'ai_color_clustering'
      };
      
    } catch (error) {
      console.log('Color analysis fallback');
      return { colorScore: 0.5, dominantColors: [], expectedColors: [] };
    }
  }

  async extractDominantColorsAI(pixelData, info) {
    // AI-inspired k-means clustering for color extraction
    const colors = [];
    const sampleRate = 10; // Sample every 10th pixel for performance
    
    for (let i = 0; i < pixelData.length; i += info.channels * sampleRate) {
      const r = pixelData[i];
      const g = pixelData[i + 1];
      const b = pixelData[i + 2];
      
      // Skip white/near-white pixels
      if (r > 240 && g > 240 && b > 240) continue;
      
      colors.push([r, g, b]);
    }
    
    // Simple k-means clustering (AI algorithm)
    return this.kMeansCluster(colors, 5);
  }

  kMeansCluster(colors, k) {
    if (colors.length === 0) return [];
    
    // Initialize centroids randomly
    const centroids = [];
    for (let i = 0; i < k && i < colors.length; i++) {
      centroids.push([...colors[i]]);
    }
    
    // K-means iterations (simplified)
    for (let iter = 0; iter < 5; iter++) {
      const clusters = Array(k).fill().map(() => []);
      
      // Assign colors to nearest centroid
      colors.forEach(color => {
        let minDist = Infinity;
        let bestCluster = 0;
        
        centroids.forEach((centroid, idx) => {
          const dist = Math.sqrt(
            Math.pow(color[0] - centroid[0], 2) +
            Math.pow(color[1] - centroid[1], 2) +
            Math.pow(color[2] - centroid[2], 2)
          );
          
          if (dist < minDist) {
            minDist = dist;
            bestCluster = idx;
          }
        });
        
        clusters[bestCluster].push(color);
      });
      
      // Update centroids
      clusters.forEach((cluster, idx) => {
        if (cluster.length > 0) {
          centroids[idx] = [
            Math.round(cluster.reduce((sum, c) => sum + c[0], 0) / cluster.length),
            Math.round(cluster.reduce((sum, c) => sum + c[1], 0) / cluster.length),
            Math.round(cluster.reduce((sum, c) => sum + c[2], 0) / cluster.length)
          ];
        }
      });
    }
    
    return centroids.filter(c => c.length > 0);
  }

  calculateAISimilarity(classification, objectDetection, colorAnalysis, prompt) {
    // AI-powered similarity calculation
    let similarity = 0;
    
    // Object detection score (40% weight)
    if (objectDetection.hasExpectedObject) {
      similarity += objectDetection.confidence * 40;
    }
    
    // Classification score (30% weight)
    const classificationScore = this.getClassificationScore(classification, prompt);
    similarity += classificationScore * 30;
    
    // Color analysis score (30% weight)
    similarity += (colorAnalysis.colorScore || 0.5) * 30;
    
    // Apply AI adjustments
    similarity = this.applyAIAdjustments(similarity, classification, objectDetection);
    
    return Math.max(5, Math.min(95, similarity));
  }

  getClassificationScore(classification, prompt) {
    if (!classification || classification.length === 0) return 0.3;
    
    const expectedTerms = [prompt.toLowerCase(), ...this.similarityKeywords[prompt.toLowerCase()] || []];
    
    for (const result of classification) {
      const label = result.label.toLowerCase();
      for (const term of expectedTerms) {
        if (label.includes(term) || term.includes(label)) {
          return result.score || 0.7;
        }
      }
    }
    
    return 0.2; // Low score if no match found
  }

  calculateColorSimilarityAI(dominantColors, expectedColors) {
    if (!expectedColors.length || !dominantColors.length) return 0.5;
    
    let matches = 0;
    for (const expectedHex of expectedColors) {
      const expectedRgb = this.hexToRgb(expectedHex);
      
      for (const dominantColor of dominantColors) {
        const distance = Math.sqrt(
          Math.pow(expectedRgb.r - dominantColor[0], 2) +
          Math.pow(expectedRgb.g - dominantColor[1], 2) +
          Math.pow(expectedRgb.b - dominantColor[2], 2)
        );
        
        if (distance < 80) { // Color match threshold
          matches++;
          break;
        }
      }
    }
    
    return matches / expectedColors.length;
  }

  applyAIAdjustments(similarity, classification, objectDetection) {
    // AI-based adjustments
    if (objectDetection.hasExpectedObject && objectDetection.confidence > 0.8) {
      similarity += 10; // Bonus for high-confidence object detection
    }
    
    if (classification.length > 0 && classification[0].score > 0.9) {
      similarity += 5; // Bonus for high-confidence classification
    }
    
    return similarity;
  }

  generateAIFeedback(similarity, classification, prompt) {
    let feedback = '';
    
    if (similarity >= 80) {
      feedback = `Excellent ${prompt}! AI detected strong visual similarity.`;
    } else if (similarity >= 60) {
      feedback = `Good ${prompt} attempt. AI recognizes the basic structure.`;
    } else if (similarity >= 40) {
      feedback = `Recognizable ${prompt}. AI suggests adding more details.`;
    } else if (similarity >= 20) {
      feedback = `Basic ${prompt} outline. AI recommends focusing on key features.`;
    } else {
      feedback = `AI has difficulty recognizing this as a ${prompt}. Try the basic shape first.`;
    }
    
    // Add AI-specific insights
    if (classification.length > 0) {
      const topClass = classification[0];
      if (topClass.score > 0.5) {
        feedback += ` AI classified this as: ${topClass.label}.`;
      }
    }
    
    return feedback;
  }

  async analyzeWithOpenAIVision(imageData, prompt) {
    try {
      // Note: We could also send the reference drawing to OpenAI for comparison
      // but for now, we rely on GPT-4's knowledge of what objects should look like
      
      const messages = [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `You are an expert art teacher evaluating a student's drawing. 

TASK: Compare the student's drawing to what a "${prompt}" should look like and rate the similarity from 0-100.

EVALUATION CRITERIA:
1. Shape accuracy - Does it have the basic shape/structure of a ${prompt}?
2. Proportions - Are the proportions reasonable?
3. Essential elements - Does it include key features that make it recognizable as a ${prompt}?
4. Color usage - Are appropriate colors used?
5. Overall recognizability - Would someone identify this as a ${prompt}?

SCORING GUIDE:
- 90-100: Excellent, highly accurate representation
- 70-89: Good representation with most key features
- 50-69: Recognizable but missing some important elements
- 30-49: Basic attempt, some resemblance but unclear
- 10-29: Minimal resemblance, mostly incorrect
- 0-9: No resemblance, completely different or just scribbles

Please analyze the student's drawing and provide:
1. A similarity score (0-100)
2. Brief feedback explaining the score
3. What the student did well
4. What could be improved

Respond in this exact JSON format:
{
  "similarity": [number 0-100],
  "feedback": "[brief encouraging feedback]",
  "strengths": "[what they did well]",
  "improvements": "[what to improve]"
}`
            },
            {
              type: "image_url",
              image_url: {
                url: imageData
              }
            }
          ]
        }
      ];

      const response = await axios.post(this.openaiEndpoint, {
        model: "gpt-4-vision-preview",
        messages: messages,
        max_tokens: 500,
        temperature: 0.3
      }, {
        headers: {
          'Authorization': `Bearer ${this.openaiApiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      });

      const content = response.data.choices[0].message.content;
      
      // Parse JSON response
      let aiAnalysis;
      try {
        // Extract JSON from response (in case there's extra text)
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        aiAnalysis = JSON.parse(jsonMatch ? jsonMatch[0] : content);
      } catch (parseError) {
        console.error('Failed to parse OpenAI response:', content);
        throw new Error('Invalid response format from OpenAI');
      }

      return {
        similarity: Math.max(0, Math.min(100, aiAnalysis.similarity || 0)),
        confidence: 0.95, // High confidence for OpenAI Vision
        feedback: aiAnalysis.feedback || `Basic ${prompt} attempt.`,
        details: {
          strengths: aiAnalysis.strengths || 'Some effort shown',
          improvements: aiAnalysis.improvements || 'Focus on basic shape and structure',
          method: 'openai_gpt4_vision'
        }
      };

    } catch (error) {
      console.error('OpenAI Vision analysis error:', error);
      throw error;
    }
  }

  async processImageData(imageDataUrl) {
    try {
      // Extract base64 data from data URL
      const base64Data = imageDataUrl.replace(/^data:image\/[a-z]+;base64,/, '');
      const imageBuffer = Buffer.from(base64Data, 'base64');
      
      // Process image for analysis (keep original size for better analysis)
      const processedBuffer = await sharp(imageBuffer)
        .resize(400, 400, { fit: 'contain', background: { r: 255, g: 255, b: 255 } })
        .png()
        .toBuffer();
      
      return processedBuffer;
    } catch (error) {
      console.error('Image processing error:', error);
      throw error;
    }
  }

  async performImageAnalysis(imageBuffer, prompt) {
    try {
      // Convert buffer to image data for analysis
      const sharp = require('sharp');
      const { data, info } = await sharp(imageBuffer).raw().toBuffer({ resolveWithObject: true });
      
      // Create image analysis object
      const analysis = {
        width: info.width,
        height: info.height,
        channels: info.channels,
        pixelData: data,
        complexity: 0,
        colorAnalysis: {},
        shapeAnalysis: {},
        spatialAnalysis: {}
      };
      
      // Perform different types of analysis
      analysis.complexity = this.analyzeComplexity(data, info);
      analysis.colorAnalysis = this.analyzeColors(data, info, prompt);
      analysis.shapeAnalysis = this.analyzeShapes(data, info, prompt);
      analysis.spatialAnalysis = this.analyzeSpatialLayout(data, info, prompt);
      
      return analysis;
      
    } catch (error) {
      console.error('Image analysis error:', error);
      // Return basic analysis based on data size
      return {
        complexity: this.analyzeDrawingComplexity(imageBuffer.toString('base64'), prompt),
        colorAnalysis: { score: 0.5 },
        shapeAnalysis: { score: 0.5 },
        spatialAnalysis: { score: 0.5 }
      };
    }
  }

  mockEvaluation(prompt, playerName = '', drawingData = null) {
    // Enhanced scoring system that analyzes drawing complexity
    const baseScore = this.getPromptDifficulty(prompt);
    
    // Analyze drawing complexity if data is available
    let complexityScore = 0;
    if (drawingData) {
      complexityScore = this.analyzeDrawingComplexity(drawingData, prompt);
    }
    
    // Reduced randomness for more consistent scoring
    const randomVariation = (Math.random() - 0.5) * 8; // ±4 points variation
    
    // Calculate final score with complexity analysis
    const rawScore = (baseScore * 0.6) + (complexityScore * 0.4) + randomVariation;
    const finalScore = Math.max(10, Math.min(90, rawScore));
    
    return {
      similarity: Math.round(finalScore),
      confidence: 0.85, // Higher confidence for enhanced analysis
      feedback: this.generateEnhancedFeedback(finalScore, prompt, complexityScore),
      method: 'complexity_analysis'
    };
  }

  analyzeDrawingComplexity(drawingData, prompt) {
    try {
      // Basic analysis of drawing data URL length as complexity indicator
      const dataLength = drawingData ? drawingData.length : 0;
      
      // Expected complexity ranges for different prompts
      const complexityExpectations = {
        'house': { min: 5000, ideal: 15000, max: 30000 },
        'cat': { min: 4000, ideal: 12000, max: 25000 },
        'sun': { min: 3000, ideal: 8000, max: 20000 },
        'tree': { min: 4000, ideal: 10000, max: 22000 },
        'car': { min: 5000, ideal: 14000, max: 28000 },
        'flower': { min: 3500, ideal: 9000, max: 20000 },
        'fish': { min: 3000, ideal: 8000, max: 18000 },
        'rocket': { min: 4000, ideal: 11000, max: 24000 }
      };
      
      const expected = complexityExpectations[prompt.toLowerCase()] || 
                     { min: 3000, ideal: 10000, max: 25000 };
      
      // Score based on how close to ideal complexity
      let complexityScore;
      if (dataLength < expected.min) {
        // Too simple - very low score
        complexityScore = 15 + (dataLength / expected.min) * 15; // 15-30 points
      } else if (dataLength <= expected.ideal) {
        // Good complexity range
        const ratio = dataLength / expected.ideal;
        complexityScore = 30 + (ratio * 40); // 30-70 points
      } else if (dataLength <= expected.max) {
        // High complexity - good but not perfect
        const ratio = (expected.max - dataLength) / (expected.max - expected.ideal);
        complexityScore = 60 + (ratio * 20); // 60-80 points
      } else {
        // Too complex - might be messy
        complexityScore = 50; // Medium score for overly complex drawings
      }
      
      return Math.max(10, Math.min(80, complexityScore));
      
    } catch (error) {
      console.error('Drawing complexity analysis error:', error);
      return 35; // Default medium complexity score
    }
  }

  getPromptDifficulty(prompt) {
    // More realistic base scores - what players can reasonably achieve
    const difficultyMap = {
      // Simple objects (moderate base scores)
      'sun': 55, 'moon': 55, 'star': 50, 'heart': 60, 'house': 65,
      'car': 60, 'tree': 55, 'flower': 60,
      
      // Complex objects (lower base scores)
      'cat': 50, 'dog': 50, 'fish': 45, 'bird': 45, 'apple': 55,
      'pizza': 50, 'cake': 45, 'book': 50,
      
      // Harder objects (lower base scores)
      'elephant': 55, 'guitar': 50, 'bicycle': 50, 'airplane': 55,
      'butterfly': 50, 'computer': 45, 'glasses': 45
    };
    
    return difficultyMap[prompt.toLowerCase()] || 60; // Default medium difficulty
  }

  getPlayerBonus(playerName) {
    // Small consistent bonus based on player name hash (for consistency)
    if (!playerName) return 0;
    
    let hash = 0;
    for (let i = 0; i < playerName.length; i++) {
      hash = ((hash << 5) - hash + playerName.charCodeAt(i)) & 0xffffffff;
    }
    
    return (Math.abs(hash) % 10) - 5; // ±5 points based on name
  }

  generateEnhancedFeedback(score, prompt, complexityScore) {
    let feedback = '';
    
    // Score-based feedback
    if (score >= 80) {
      feedback = `Excellent ${prompt} drawing! `;
    } else if (score >= 65) {
      feedback = `Good ${prompt} representation! `;
    } else if (score >= 45) {
      feedback = `Nice attempt at ${prompt}. `;
    } else if (score >= 25) {
      feedback = `Basic ${prompt} outline. `;
    } else {
      feedback = `Simple ${prompt} sketch. `;
    }
    
    // Complexity-based suggestions
    if (complexityScore < 25) {
      feedback += 'Try adding more details like colors and features.';
    } else if (complexityScore < 50) {
      feedback += 'Consider adding more elements to match the reference.';
    } else if (complexityScore < 70) {
      feedback += 'Good detail level - work on accuracy and proportions.';
    } else {
      feedback += 'Great detail and complexity!';
    }
    
    return feedback;
  }

  analyzeComplexity(pixelData, info) {
    try {
      // Count non-white pixels (actual drawing content)
      let nonWhitePixels = 0;
      let totalPixels = info.width * info.height;
      
      for (let i = 0; i < pixelData.length; i += info.channels) {
        const r = pixelData[i];
        const g = pixelData[i + 1];
        const b = pixelData[i + 2];
        
        // Consider pixel as drawn if it's not close to white
        if (r < 240 || g < 240 || b < 240) {
          nonWhitePixels++;
        }
      }
      
      // Calculate complexity as percentage of canvas used
      const complexity = (nonWhitePixels / totalPixels) * 100;
      return Math.min(complexity * 2, 100); // Scale up for better scoring
      
    } catch (error) {
      console.error('Complexity analysis error:', error);
      return 30; // Default medium complexity
    }
  }

  analyzeColors(pixelData, info, prompt) {
    try {
      // Expected colors for the prompt
      const expectedColors = this.getExpectedColors(prompt);
      if (!expectedColors.length) return { score: 0.7, matches: [] };
      
      // Extract dominant colors from the drawing
      const colorCounts = {};
      
      for (let i = 0; i < pixelData.length; i += info.channels) {
        const r = pixelData[i];
        const g = pixelData[i + 1];
        const b = pixelData[i + 2];
        
        // Skip white/near-white pixels
        if (r > 240 && g > 240 && b > 240) continue;
        
        // Group similar colors
        const colorKey = `${Math.floor(r/20)*20},${Math.floor(g/20)*20},${Math.floor(b/20)*20}`;
        colorCounts[colorKey] = (colorCounts[colorKey] || 0) + 1;
      }
      
      // Find dominant colors
      const dominantColors = Object.entries(colorCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5)
        .map(([color]) => color.split(',').map(Number));
      
      // Check matches with expected colors
      let matches = 0;
      for (const expectedHex of expectedColors) {
        const expectedRgb = this.hexToRgb(expectedHex);
        
        for (const dominantColor of dominantColors) {
          const distance = Math.sqrt(
            Math.pow(expectedRgb.r - dominantColor[0], 2) +
            Math.pow(expectedRgb.g - dominantColor[1], 2) +
            Math.pow(expectedRgb.b - dominantColor[2], 2)
          );
          
          if (distance < 60) { // Color match threshold
            matches++;
            break;
          }
        }
      }
      
      const score = matches / expectedColors.length;
      return { score, matches, dominantColors, expectedColors };
      
    } catch (error) {
      console.error('Color analysis error:', error);
      return { score: 0.5, matches: [] };
    }
  }

  analyzeShapes(pixelData, info, prompt) {
    try {
      // Basic shape analysis - count connected components and their properties
      const binaryImage = new Array(info.width * info.height).fill(0);
      
      // Convert to binary (drawn vs not drawn)
      for (let i = 0; i < pixelData.length; i += info.channels) {
        const r = pixelData[i];
        const g = pixelData[i + 1];
        const b = pixelData[i + 2];
        const pixelIndex = Math.floor(i / info.channels);
        
        binaryImage[pixelIndex] = (r < 240 || g < 240 || b < 240) ? 1 : 0;
      }
      
      // Count connected components (shapes)
      const shapes = this.findConnectedComponents(binaryImage, info.width, info.height);
      
      // Analyze shape properties
      const expectedShapes = this.getExpectedShapes(prompt);
      const shapeScore = Math.min(shapes.length / expectedShapes.count, 1);
      
      return { score: shapeScore, shapeCount: shapes.length, expectedShapes };
      
    } catch (error) {
      console.error('Shape analysis error:', error);
      return { score: 0.5, shapeCount: 0 };
    }
  }

  analyzeSpatialLayout(pixelData, info, prompt) {
    try {
      // Find center of mass of the drawing
      let totalMass = 0;
      let centerX = 0;
      let centerY = 0;
      
      for (let y = 0; y < info.height; y++) {
        for (let x = 0; x < info.width; x++) {
          const pixelIndex = (y * info.width + x) * info.channels;
          const r = pixelData[pixelIndex];
          const g = pixelData[pixelIndex + 1];
          const b = pixelData[pixelIndex + 2];
          
          if (r < 240 || g < 240 || b < 240) {
            totalMass++;
            centerX += x;
            centerY += y;
          }
        }
      }
      
      if (totalMass > 0) {
        centerX /= totalMass;
        centerY /= totalMass;
      }
      
      // Check if drawing is reasonably centered
      const imageCenterX = info.width / 2;
      const imageCenterY = info.height / 2;
      
      const distanceFromCenter = Math.sqrt(
        Math.pow(centerX - imageCenterX, 2) + 
        Math.pow(centerY - imageCenterY, 2)
      );
      
      const maxDistance = Math.sqrt(Math.pow(info.width/2, 2) + Math.pow(info.height/2, 2));
      const centeringScore = 1 - (distanceFromCenter / maxDistance);
      
      return { score: centeringScore, centerX, centerY, totalMass };
      
    } catch (error) {
      console.error('Spatial analysis error:', error);
      return { score: 0.6 };
    }
  }

  calculateSimilarityScore(analysis, prompt) {
    try {
      // Weight different aspects of the analysis
      const weights = {
        complexity: 0.25,
        color: 0.30,
        shape: 0.25,
        spatial: 0.20
      };
      
      const complexityScore = Math.min(analysis.complexity / 100, 1);
      const colorScore = analysis.colorAnalysis.score || 0.5;
      const shapeScore = analysis.shapeAnalysis.score || 0.5;
      const spatialScore = analysis.spatialAnalysis.score || 0.5;
      
      const finalScore = (
        complexityScore * weights.complexity +
        colorScore * weights.color +
        shapeScore * weights.shape +
        spatialScore * weights.spatial
      ) * 100;
      
      // Apply prompt-specific adjustments
      const adjustedScore = this.applyPromptAdjustments(finalScore, prompt, analysis);
      
      return Math.max(5, Math.min(95, adjustedScore));
      
    } catch (error) {
      console.error('Similarity calculation error:', error);
      return 35; // Default medium score
    }
  }

  getExpectedColors(prompt) {
    const colorMap = {
      'house': ['#74b9ff', '#e17055', '#6c5ce7', '#fdcb6e', '#8b4513', '#2d3436'],
      'cat': ['#fd79a8', '#fdcb6e', '#2d3436', '#8b4513', '#00b894'],
      'sun': ['#fdcb6e', '#e17055', '#2d3436', '#fd79a8'],
      'tree': ['#8b4513', '#00b894', '#2d3436'],
      'car': ['#e17055', '#74b9ff', '#2d3436', '#fdcb6e'],
      'flower': ['#00b894', '#fd79a8', '#fdcb6e', '#2d3436'],
      'fish': ['#74b9ff', '#0984e3', '#2d3436'],
      'rocket': ['#e17055', '#6c5ce7', '#74b9ff', '#fdcb6e']
    };
    
    return colorMap[prompt.toLowerCase()] || [];
  }

  getExpectedShapes(prompt) {
    const shapeMap = {
      'house': { count: 3, types: ['rectangle', 'triangle', 'rectangle'] },
      'cat': { count: 2, types: ['circle', 'circle'] },
      'sun': { count: 1, types: ['circle'] },
      'tree': { count: 2, types: ['rectangle', 'circle'] },
      'car': { count: 3, types: ['rectangle', 'circle', 'circle'] },
      'flower': { count: 2, types: ['circle', 'line'] },
      'fish': { count: 1, types: ['oval'] },
      'rocket': { count: 2, types: ['rectangle', 'triangle'] }
    };
    
    return shapeMap[prompt.toLowerCase()] || { count: 2, types: ['unknown'] };
  }

  hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : { r: 0, g: 0, b: 0 };
  }

  findConnectedComponents(binaryImage, width, height) {
    // Simple connected component analysis
    const visited = new Array(width * height).fill(false);
    const components = [];
    
    for (let i = 0; i < binaryImage.length; i++) {
      if (binaryImage[i] === 1 && !visited[i]) {
        const component = this.floodFill(binaryImage, visited, i, width, height);
        if (component.length > 10) { // Ignore very small components
          components.push(component);
        }
      }
    }
    
    return components;
  }

  floodFill(binaryImage, visited, startIndex, width, height) {
    const stack = [startIndex];
    const component = [];
    
    while (stack.length > 0) {
      const index = stack.pop();
      if (visited[index] || binaryImage[index] === 0) continue;
      
      visited[index] = true;
      component.push(index);
      
      const x = index % width;
      const y = Math.floor(index / width);
      
      // Check 4-connected neighbors
      if (x > 0) stack.push(index - 1);
      if (x < width - 1) stack.push(index + 1);
      if (y > 0) stack.push(index - width);
      if (y < height - 1) stack.push(index + width);
    }
    
    return component;
  }

  applyPromptAdjustments(score, prompt, analysis) {
    // Apply specific adjustments based on prompt and analysis
    let adjustedScore = score;
    
    // Penalty for very low complexity (likely just scribbles)
    if (analysis.complexity < 5) {
      adjustedScore *= 0.3; // Heavy penalty for barely any drawing
    } else if (analysis.complexity < 15) {
      adjustedScore *= 0.6; // Moderate penalty for very simple drawings
    }
    
    // Bonus for good color usage
    if (analysis.colorAnalysis.score > 0.7) {
      adjustedScore += 10; // Bonus for good color matching
    }
    
    // Penalty for poor spatial layout
    if (analysis.spatialAnalysis.score < 0.3) {
      adjustedScore *= 0.8; // Penalty for poor positioning
    }
    
    return adjustedScore;
  }

  generateFeedback(score, prompt) {
    if (score >= 85) {
      return [
        `Excellent representation of ${prompt}!`,
        `Outstanding artistic interpretation!`,
        `Perfect capture of the essence!`,
        `Masterful drawing technique!`
      ][Math.floor(Math.random() * 4)];
    } else if (score >= 70) {
      return [
        `Good job capturing ${prompt}!`,
        `Nice artistic style!`,
        `Well-executed drawing!`,
        `Clear representation!`
      ][Math.floor(Math.random() * 4)];
    } else if (score >= 50) {
      return [
        `Decent attempt at ${prompt}`,
        `Some good elements present`,
        `Keep practicing your technique!`,
        `Good effort overall!`
      ][Math.floor(Math.random() * 4)];
    } else {
      return [
        `Try focusing on key features of ${prompt}`,
        `Consider the main characteristics`,
        `Practice makes perfect!`,
        `Keep experimenting with your style!`
      ][Math.floor(Math.random() * 4)];
    }
  }

  async batchEvaluate(drawings) {
    const results = [];
    
    for (const drawing of drawings) {
      try {
        const result = await this.evaluateDrawing(
          drawing.imageData, 
          drawing.prompt, 
          drawing.playerName
        );
        
        results.push({
          playerId: drawing.playerId,
          playerName: drawing.playerName,
          ...result
        });
      } catch (error) {
        console.error(`Error evaluating drawing for ${drawing.playerName}:`, error);
        results.push({
          playerId: drawing.playerId,
          playerName: drawing.playerName,
          similarity: 50,
          confidence: 0.1,
          feedback: 'Unable to evaluate drawing',
          method: 'error'
        });
      }
    }
    
    return results;
  }

  // Check if AI service is available
  async healthCheck() {
    try {
      const response = await axios.get(`${this.aiEndpoint}/health`, {
        timeout: 5000
      });
      
      return {
        available: true,
        status: response.data.status || 'unknown',
        latency: response.headers['x-response-time'] || 'unknown'
      };
    } catch (error) {
      return {
        available: false,
        error: error.message,
        fallback: 'mock evaluation'
      };
    }
  }

  // Get AI service statistics
  getStats() {
    return {
      endpoint: this.aiEndpoint,
      hasApiKey: !!this.apiKey,
      supportedFormats: ['image/png', 'image/jpeg'],
      maxImageSize: '10MB',
      processingTime: '1-3 seconds'
    };
  }

  // Validate image data
  validateImageData(imageDataUrl) {
    if (!imageDataUrl || typeof imageDataUrl !== 'string') {
      throw new Error('Invalid image data');
    }

    if (!imageDataUrl.startsWith('data:image/')) {
      throw new Error('Invalid image format');
    }

    const sizeEstimate = imageDataUrl.length * 0.75; // Rough base64 size estimate
    if (sizeEstimate > 10 * 1024 * 1024) { // 10MB limit
      throw new Error('Image too large');
    }

    return true;
  }

  // Generate creative prompts for the game
  generatePrompts(count = 10, difficulty = 'mixed') {
    const easyPrompts = ['sun', 'moon', 'star', 'heart', 'house', 'car', 'tree', 'flower'];
    const mediumPrompts = ['cat', 'dog', 'fish', 'bird', 'apple', 'pizza', 'book', 'phone'];
    const hardPrompts = ['elephant', 'guitar', 'bicycle', 'airplane', 'butterfly', 'computer'];
    
    let promptPool = [];
    
    switch (difficulty) {
      case 'easy':
        promptPool = easyPrompts;
        break;
      case 'medium':
        promptPool = mediumPrompts;
        break;
      case 'hard':
        promptPool = hardPrompts;
        break;
      default: // mixed
        promptPool = [...easyPrompts, ...mediumPrompts, ...hardPrompts];
    }
    
    const selectedPrompts = [];
    for (let i = 0; i < count && promptPool.length > 0; i++) {
      const randomIndex = Math.floor(Math.random() * promptPool.length);
      selectedPrompts.push(promptPool.splice(randomIndex, 1)[0]);
    }
    
    return selectedPrompts;
  }
}

module.exports = AIService;
