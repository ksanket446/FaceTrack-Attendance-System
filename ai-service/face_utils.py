import base64
import cv2
import numpy as np
from deepface import DeepFace

def base64_to_cv2(base64_string):
    """Converts a base64 string to a cv2 image."""
    if ',' in base64_string:
        base64_string = base64_string.split(',')[1]
    img_data = base64.b64decode(base64_string)
    np_arr = np.frombuffer(img_data, np.uint8)
    img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    return img

def cv2_to_base64(img):
    """Converts a cv2 image to a base64 string."""
    _, buffer = cv2.imencode('.jpg', img)
    return base64.b64encode(buffer).decode('utf-8')

def get_face_encoding(img):
    """Gets face encoding using Facenet512."""
    try:
        # DeepFace returns a list of dictionaries if multiple faces or one face
        # Extract embeddings
        objs = DeepFace.represent(img_path=img, model_name="Facenet512", enforce_detection=True)
        if len(objs) > 1:
            raise ValueError("Multiple faces detected")
        if len(objs) == 0:
            raise ValueError("No face detected")
        
        return objs[0]["embedding"]
    except Exception as e:
        raise ValueError(f"Error extracting face: {str(e)}")

def verify_face(img1_encoding, img2):
    """Verifies a captured face image against a stored encoding."""
    try:
        # Find embedding of the new image
        objs = DeepFace.represent(img_path=img2, model_name="Facenet512", enforce_detection=True)
        if len(objs) == 0:
            raise ValueError("No face detected")
        img2_encoding = objs[0]["embedding"]
        
        # Calculate cosine distance or euclidian L2
        # DeepFace Facenet512 threshold for cosine is usually ~0.30
        distance = find_cosine_distance(img1_encoding, img2_encoding)
        threshold = 0.40
        print(f"[AI] Face distance: {distance:.4f} (Threshold: {threshold})")
        
        return {
            "matched": distance < threshold,
            "confidence": max(0.0, 1.0 - distance)
        }
    except Exception as e:
        raise ValueError(f"Error verifying face: {str(e)}")

def find_cosine_distance(source_representation, test_representation):
    a = np.matmul(np.transpose(source_representation), test_representation)
    b = np.sum(np.multiply(source_representation, source_representation))
    c = np.sum(np.multiply(test_representation, test_representation))
    return 1 - (a / (np.sqrt(b) * np.sqrt(c)))
