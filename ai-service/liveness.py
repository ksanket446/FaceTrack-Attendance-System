import cv2
import numpy as np

def check_liveness(img):
    """
    Basic liveness check.
    For a single frame, this might look at blur, texture, or lighting.
    A production app would use sequential frames (eye blink) or a 3D depth model.
    Here we implement a basic blur/texture check as a placeholder for "liveness".
    """
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # Calculate Laplacian variance (measure of focus/blur)
    # A very blurry image might be a printed photo
    laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
    
    # Define a threshold for blur
    if laplacian_var < 50: 
        return False, "Image too blurry, might be a spoof"
        
    return True, "Live"
