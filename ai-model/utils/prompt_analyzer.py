import re
import logging
from typing import Dict, List, Set, Optional
import json
import os

logger = logging.getLogger(__name__)

class PromptAnalyzer:
    """
    Utility class for analyzing and understanding drawing prompts
    """
    
    def __init__(self):
        self.prompt_categories = {
            'animals': {
                'keywords': ['cat', 'dog', 'bird', 'fish', 'elephant', 'lion', 'bear', 'rabbit', 
                           'mouse', 'tiger', 'horse', 'cow', 'pig', 'sheep', 'goat', 'chicken',
                           'duck', 'snake', 'frog', 'turtle', 'butterfly', 'bee', 'spider'],
                'features': ['organic_shapes', 'curved_lines', 'detailed_features', 'symmetrical'],
                'complexity': 'medium'
            },
            'vehicles': {
                'keywords': ['car', 'bicycle', 'airplane', 'boat', 'train', 'bus', 'truck', 
                           'motorcycle', 'helicopter', 'ship', 'submarine'],
                'features': ['geometric_shapes', 'circular_shapes', 'linear_elements', 'symmetrical'],
                'complexity': 'medium'
            },
            'buildings': {
                'keywords': ['house', 'building', 'castle', 'church', 'school', 'hospital', 
                           'tower', 'bridge', 'barn', 'garage'],
                'features': ['geometric_shapes', 'linear_elements', 'rectangular', 'symmetrical'],
                'complexity': 'medium'
            },
            'nature': {
                'keywords': ['tree', 'flower', 'grass', 'mountain', 'river', 'ocean', 'cloud', 
                           'forest', 'beach', 'desert', 'volcano', 'island'],
                'features': ['organic_shapes', 'curved_lines', 'irregular_shapes'],
                'complexity': 'medium'
            },
            'celestial': {
                'keywords': ['sun', 'moon', 'star', 'planet', 'comet', 'galaxy', 'constellation'],
                'features': ['circular_shapes', 'linear_elements', 'symmetrical', 'radial'],
                'complexity': 'simple'
            },
            'food': {
                'keywords': ['apple', 'banana', 'orange', 'pizza', 'cake', 'ice cream', 'cookie', 
                           'bread', 'hamburger', 'hot dog', 'sandwich', 'donut', 'pie'],
                'features': ['organic_shapes', 'circular_shapes', 'detailed_features'],
                'complexity': 'simple'
            },
            'objects': {
                'keywords': ['book', 'pen', 'chair', 'table', 'bed', 'door', 'window', 'clock', 
                           'lamp', 'mirror', 'key', 'lock', 'umbrella', 'bag', 'shoe', 'hat'],
                'features': ['geometric_shapes', 'functional_design', 'recognizable_form'],
                'complexity': 'simple'
            },
            'shapes': {
                'keywords': ['circle', 'square', 'triangle', 'rectangle', 'diamond', 'oval', 
                           'hexagon', 'pentagon', 'octagon'],
                'features': ['geometric_shapes', 'symmetrical', 'simple_form'],
                'complexity': 'simple'
            },
            'emotions': {
                'keywords': ['smile', 'happy', 'sad', 'angry', 'surprised', 'heart', 'love'],
                'features': ['curved_lines', 'expressive', 'simple_form'],
                'complexity': 'simple'
            },
            'body_parts': {
                'keywords': ['eye', 'hand', 'foot', 'face', 'head', 'arm', 'leg', 'finger'],
                'features': ['organic_shapes', 'detailed_features', 'anatomical'],
                'complexity': 'medium'
            }
        }
        
        # Difficulty mapping
        self.difficulty_levels = {
            'simple': {
                'expected_features': 1-3,
                'drawing_time': 30-60,
                'detail_level': 'low',
                'base_score': 70
            },
            'medium': {
                'expected_features': 3-6,
                'drawing_time': 60-120,
                'detail_level': 'medium',
                'base_score': 60
            },
            'complex': {
                'expected_features': 6-10,
                'drawing_time': 120-180,
                'detail_level': 'high',
                'base_score': 50
            }
        }
        
        # Synonyms and related words
        self.synonyms = {
            'cat': ['kitten', 'feline', 'kitty'],
            'dog': ['puppy', 'canine', 'doggy'],
            'car': ['automobile', 'vehicle', 'auto'],
            'house': ['home', 'building', 'residence'],
            'tree': ['plant', 'oak', 'pine', 'maple'],
            'flower': ['bloom', 'blossom', 'petal'],
            'sun': ['solar', 'sunshine', 'daylight'],
            'moon': ['lunar', 'crescent', 'moonlight'],
            'star': ['stellar', 'twinkle', 'constellation'],
            'heart': ['love', 'valentine', 'romantic'],
            'smile': ['happy', 'grin', 'cheerful'],
            'eye': ['vision', 'sight', 'pupil'],
            'hand': ['palm', 'finger', 'fist'],
            'bird': ['fly', 'wing', 'feather', 'beak'],
            'fish': ['swim', 'fin', 'scale', 'aquatic']
        }
        
        # Load additional prompt data if available
        self.load_extended_prompt_data()
    
    def load_extended_prompt_data(self):
        """Load extended prompt data from external files if available"""
        try:
            # Try to load additional prompt categories from JSON file
            data_file = os.path.join(os.path.dirname(__file__), 'prompt_data.json')
            if os.path.exists(data_file):
                with open(data_file, 'r') as f:
                    extended_data = json.load(f)
                    self.prompt_categories.update(extended_data.get('categories', {}))
                    self.synonyms.update(extended_data.get('synonyms', {}))
                logger.info("Loaded extended prompt data")
        except Exception as e:
            logger.warning(f"Could not load extended prompt data: {str(e)}")
    
    def analyze(self, prompt: str) -> Dict:
        """
        Analyze a prompt and return detailed information
        """
        try:
            prompt_clean = self.clean_prompt(prompt)
            
            analysis = {
                'original_prompt': prompt,
                'cleaned_prompt': prompt_clean,
                'category': self.categorize_prompt(prompt_clean),
                'difficulty': self.assess_difficulty(prompt_clean),
                'expected_features': self.get_expected_features(prompt_clean),
                'synonyms': self.get_synonyms(prompt_clean),
                'drawing_hints': self.generate_drawing_hints(prompt_clean),
                'evaluation_criteria': self.get_evaluation_criteria(prompt_clean),
                'common_mistakes': self.get_common_mistakes(prompt_clean),
                'success_indicators': self.get_success_indicators(prompt_clean)
            }
            
            return analysis
            
        except Exception as e:
            logger.error(f"Prompt analysis error: {str(e)}")
            return self.get_default_analysis(prompt)
    
    def clean_prompt(self, prompt: str) -> str:
        """Clean and normalize the prompt"""
        try:
            # Convert to lowercase
            cleaned = prompt.lower().strip()
            
            # Remove special characters but keep spaces and hyphens
            cleaned = re.sub(r'[^\w\s\-]', '', cleaned)
            
            # Remove extra whitespace
            cleaned = re.sub(r'\s+', ' ', cleaned)
            
            # Handle compound words
            cleaned = cleaned.replace('-', ' ')
            
            return cleaned
            
        except Exception as e:
            logger.error(f"Prompt cleaning error: {str(e)}")
            return prompt.lower().strip()
    
    def categorize_prompt(self, prompt: str) -> Dict:
        """Categorize the prompt into predefined categories"""
        try:
            categories_found = []
            confidence_scores = {}
            
            for category, data in self.prompt_categories.items():
                keywords = data['keywords']
                
                # Direct keyword match
                if prompt in keywords:
                    categories_found.append(category)
                    confidence_scores[category] = 1.0
                    continue
                
                # Partial keyword match
                for keyword in keywords:
                    if keyword in prompt or prompt in keyword:
                        categories_found.append(category)
                        confidence_scores[category] = 0.8
                        break
                
                # Synonym match
                for keyword in keywords:
                    if keyword in self.synonyms:
                        for synonym in self.synonyms[keyword]:
                            if synonym in prompt:
                                categories_found.append(category)
                                confidence_scores[category] = 0.6
                                break
            
            # Return the best match or default
            if categories_found:
                best_category = max(categories_found, key=lambda x: confidence_scores.get(x, 0))
                return {
                    'primary': best_category,
                    'all_matches': categories_found,
                    'confidence': confidence_scores.get(best_category, 0),
                    'features': self.prompt_categories[best_category]['features'],
                    'complexity': self.prompt_categories[best_category]['complexity']
                }
            else:
                return {
                    'primary': 'unknown',
                    'all_matches': [],
                    'confidence': 0.1,
                    'features': ['generic_shape'],
                    'complexity': 'medium'
                }
                
        except Exception as e:
            logger.error(f"Prompt categorization error: {str(e)}")
            return {'primary': 'unknown', 'confidence': 0.1}
    
    def assess_difficulty(self, prompt: str) -> Dict:
        """Assess the difficulty level of drawing the prompt"""
        try:
            category_info = self.categorize_prompt(prompt)
            base_complexity = category_info.get('complexity', 'medium')
            
            # Adjust difficulty based on specific prompt characteristics
            difficulty_modifiers = {
                'detailed': ['elephant', 'bicycle', 'airplane', 'computer', 'guitar'],
                'simple': ['circle', 'square', 'triangle', 'sun', 'moon', 'star'],
                'medium': ['cat', 'dog', 'house', 'car', 'tree', 'flower']
            }
            
            final_difficulty = base_complexity
            
            # Check for specific difficulty modifiers
            for difficulty, keywords in difficulty_modifiers.items():
                if any(keyword in prompt for keyword in keywords):
                    final_difficulty = difficulty
                    break
            
            # Map to complexity if not found
            if final_difficulty not in self.difficulty_levels:
                final_difficulty = 'medium'
            
            difficulty_info = self.difficulty_levels[final_difficulty].copy()
            difficulty_info['level'] = final_difficulty
            
            return difficulty_info
            
        except Exception as e:
            logger.error(f"Difficulty assessment error: {str(e)}")
            return self.difficulty_levels['medium']
    
    def get_expected_features(self, prompt: str) -> List[str]:
        """Get expected visual features for the prompt"""
        try:
            category_info = self.categorize_prompt(prompt)
            base_features = category_info.get('features', [])
            
            # Add prompt-specific features
            specific_features = {
                'cat': ['pointed_ears', 'whiskers', 'tail', 'four_legs'],
                'dog': ['floppy_ears', 'tail', 'four_legs', 'snout'],
                'house': ['roof', 'door', 'windows', 'walls'],
                'car': ['wheels', 'windows', 'doors', 'headlights'],
                'tree': ['trunk', 'branches', 'leaves', 'roots'],
                'flower': ['petals', 'stem', 'center', 'leaves'],
                'sun': ['circular_center', 'rays', 'bright_color'],
                'moon': ['crescent_or_circle', 'craters', 'glow'],
                'star': ['pointed_shape', 'multiple_points', 'bright'],
                'heart': ['curved_top', 'pointed_bottom', 'symmetrical'],
                'bicycle': ['two_wheels', 'frame', 'handlebars', 'pedals'],
                'airplane': ['wings', 'body', 'tail', 'propeller_or_engines']
            }
            
            prompt_features = specific_features.get(prompt, [])
            
            return base_features + prompt_features
            
        except Exception as e:
            logger.error(f"Expected features error: {str(e)}")
            return ['basic_shape']
    
    def get_synonyms(self, prompt: str) -> List[str]:
        """Get synonyms and related words for the prompt"""
        try:
            direct_synonyms = self.synonyms.get(prompt, [])
            
            # Add category-based related words
            category_info = self.categorize_prompt(prompt)
            category = category_info.get('primary', 'unknown')
            
            if category in self.prompt_categories:
                related_words = [word for word in self.prompt_categories[category]['keywords'] 
                               if word != prompt][:3]  # Limit to 3 related words
                return direct_synonyms + related_words
            
            return direct_synonyms
            
        except Exception as e:
            logger.error(f"Synonyms retrieval error: {str(e)}")
            return []
    
    def generate_drawing_hints(self, prompt: str) -> List[str]:
        """Generate helpful drawing hints for the prompt"""
        try:
            hints = {
                'cat': [
                    "Start with a circular head and add pointed ears",
                    "Don't forget the whiskers and tail",
                    "Cats have almond-shaped eyes"
                ],
                'dog': [
                    "Begin with the head shape - can be round or elongated",
                    "Add floppy or pointed ears depending on breed",
                    "Include a wagging tail and four legs"
                ],
                'house': [
                    "Start with a square or rectangle for the main structure",
                    "Add a triangular roof on top",
                    "Include a door and windows for detail"
                ],
                'car': [
                    "Draw a rectangular body first",
                    "Add two or four circular wheels",
                    "Include windows and headlights"
                ],
                'tree': [
                    "Start with a vertical trunk",
                    "Add branches extending outward",
                    "Crown with leaves or foliage"
                ],
                'sun': [
                    "Draw a large circle in the center",
                    "Add straight lines radiating outward as rays",
                    "Make it bright and cheerful"
                ],
                'circle': [
                    "Try to make it as round as possible",
                    "Keep the line smooth and connected",
                    "Consistent curve all around"
                ]
            }
            
            return hints.get(prompt, [
                f"Focus on the main shape of {prompt}",
                f"Include the most recognizable features of {prompt}",
                "Keep it simple but clear"
            ])
            
        except Exception as e:
            logger.error(f"Drawing hints generation error: {str(e)}")
            return [f"Draw the basic shape of {prompt}"]
    
    def get_evaluation_criteria(self, prompt: str) -> Dict:
        """Get specific evaluation criteria for the prompt"""
        try:
            category_info = self.categorize_prompt(prompt)
            difficulty = self.assess_difficulty(prompt)
            
            criteria = {
                'shape_accuracy': 0.3,  # How well the overall shape matches
                'feature_presence': 0.25,  # Are key features present
                'proportions': 0.2,  # Are proportions reasonable
                'detail_level': 0.15,  # Appropriate level of detail
                'recognizability': 0.1  # Is it recognizable as the prompt
            }
            
            # Adjust weights based on difficulty
            if difficulty['level'] == 'simple':
                criteria['shape_accuracy'] = 0.4
                criteria['feature_presence'] = 0.3
                criteria['detail_level'] = 0.1
            elif difficulty['level'] == 'complex':
                criteria['detail_level'] = 0.3
                criteria['feature_presence'] = 0.3
                criteria['shape_accuracy'] = 0.2
            
            return criteria
            
        except Exception as e:
            logger.error(f"Evaluation criteria error: {str(e)}")
            return {
                'shape_accuracy': 0.4,
                'feature_presence': 0.3,
                'recognizability': 0.3
            }
    
    def get_common_mistakes(self, prompt: str) -> List[str]:
        """Get common mistakes people make when drawing this prompt"""
        try:
            mistakes = {
                'cat': [
                    "Forgetting whiskers or making them too short",
                    "Making ears too small or round instead of pointed",
                    "Not including a tail"
                ],
                'dog': [
                    "Making all dogs look the same regardless of breed",
                    "Forgetting the tail or making it too short",
                    "Not showing the snout properly"
                ],
                'house': [
                    "Making the roof too small for the base",
                    "Forgetting doors or windows",
                    "Making it look flat instead of 3D"
                ],
                'car': [
                    "Making wheels too small or forgetting them",
                    "Not showing any windows",
                    "Making it look like a box"
                ],
                'circle': [
                    "Not closing the circle completely",
                    "Making it too angular or square-like",
                    "Inconsistent curve thickness"
                ]
            }
            
            return mistakes.get(prompt, [
                f"Not capturing the essential shape of {prompt}",
                f"Missing key identifying features of {prompt}"
            ])
            
        except Exception as e:
            logger.error(f"Common mistakes error: {str(e)}")
            return []
    
    def get_success_indicators(self, prompt: str) -> List[str]:
        """Get indicators of a successful drawing"""
        try:
            indicators = {
                'cat': [
                    "Clearly recognizable as a feline",
                    "Has pointed ears and whiskers",
                    "Shows typical cat proportions"
                ],
                'dog': [
                    "Unmistakably canine in appearance",
                    "Shows appropriate ear type",
                    "Has four legs and a tail"
                ],
                'house': [
                    "Looks like a dwelling",
                    "Has clear roof, walls, and entrance",
                    "Proportions make architectural sense"
                ],
                'circle': [
                    "Forms a complete closed curve",
                    "Maintains consistent roundness",
                    "No obvious flat sides or corners"
                ]
            }
            
            return indicators.get(prompt, [
                f"Clearly identifiable as {prompt}",
                f"Contains main characteristics of {prompt}",
                "Well-proportioned and recognizable"
            ])
            
        except Exception as e:
            logger.error(f"Success indicators error: {str(e)}")
            return [f"Recognizable as {prompt}"]
    
    def get_default_analysis(self, prompt: str) -> Dict:
        """Return default analysis for unknown prompts"""
        return {
            'original_prompt': prompt,
            'cleaned_prompt': prompt.lower().strip(),
            'category': {'primary': 'unknown', 'confidence': 0.1},
            'difficulty': self.difficulty_levels['medium'],
            'expected_features': ['basic_shape'],
            'synonyms': [],
            'drawing_hints': [f"Draw the basic shape of {prompt}"],
            'evaluation_criteria': {
                'shape_accuracy': 0.4,
                'recognizability': 0.6
            },
            'common_mistakes': [],
            'success_indicators': [f"Recognizable as {prompt}"]
        }
