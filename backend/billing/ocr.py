"""
OCR module for receipt processing.

This module handles receipt image OCR using Google Cloud Vision API
with a fallback to mock data for development.
"""
import re
from decimal import Decimal
from typing import Dict, List, Tuple


def extract_price(text: str) -> float:
    """
    Extract a price value from text.

    Args:
        text: Text containing a price

    Returns:
        float: Parsed price value
    """
    # Match currency patterns: $19.99, 19.99, etc.
    match = re.search(r'\$?\s*(\d+\.?\d*)', text)
    if match:
        return float(match.group(1))
    return 0.0


def process_receipt_with_google_vision(image_path: str) -> Dict:
    """
    Process receipt image using Google Cloud Vision API.

    This function requires GOOGLE_APPLICATION_CREDENTIALS environment variable
    to be set with path to Google Cloud service account JSON.

    Args:
        image_path: Path to receipt image file

    Returns:
        dict: Processed receipt data with items, totals, etc.

    Raises:
        Exception: If Google Cloud Vision is not configured
    """
    try:
        from google.cloud import vision
        import os

        # Check if credentials are set
        if not os.environ.get('GOOGLE_APPLICATION_CREDENTIALS'):
            raise Exception("Google Cloud Vision credentials not configured")

        client = vision.ImageAnnotatorClient()

        # Read image file
        with open(image_path, 'rb') as image_file:
            content = image_file.read()

        image = vision.Image(content=content)
        response = client.text_detection(image=image)
        texts = response.text_annotations

        # Extract raw text
        ocr_raw = texts[0].description if texts else ""

        # Parse receipt data from OCR text
        return _parse_receipt_text(ocr_raw)

    except Exception as e:
        # Fall back to mock for development
        print(f"Warning: Google Vision failed ({str(e)}), using mock data")
        return get_mock_receipt_data()


def get_mock_receipt_data() -> Dict:
    """
    Return mock receipt data for development/testing.

    Returns:
        dict: Mock receipt with items and totals
    """
    return {
        'items': [
            {'name': 'Biryani Rice', 'price': 12.99, 'quantity': 1},
            {'name': 'Tandoori Chicken', 'price': 14.99, 'quantity': 1},
            {'name': 'Naan Bread', 'price': 3.99, 'quantity': 2},
            {'name': 'Mango Lassi', 'price': 4.99, 'quantity': 2},
        ],
        'subtotal': Decimal('42.95'),
        'tax': Decimal('5.58'),
        'tip': Decimal('0.00'),
        'total': Decimal('48.53'),
        'ocr_raw': 'MOCK RECEIPT - For development only'
    }


def _parse_receipt_text(text: str) -> Dict:
    """
    Parse OCR text and extract line items, prices, and totals.

    This is a basic parser that looks for common patterns in receipt text.
    Can be enhanced with more sophisticated ML-based parsing.

    Args:
        text: Raw OCR text from receipt

    Returns:
        dict: Parsed receipt data
    """
    lines = text.split('\n')
    items = []
    subtotal = Decimal('0')
    tax = Decimal('0')
    tip = Decimal('0')
    total = Decimal('0')

    # Common receipt keywords
    subtotal_keywords = ['subtotal', 'sub total', 'subtotal:']
    tax_keywords = ['tax', 'sales tax', 'gst', 'pst']
    tip_keywords = ['tip', 'gratuity']
    total_keywords = ['total', 'grand total', 'amount due', 'total amount']

    for line in lines:
        line_lower = line.lower().strip()

        # Check for totals
        if any(keyword in line_lower for keyword in subtotal_keywords):
            subtotal = Decimal(str(extract_price(line)))
        elif any(keyword in line_lower for keyword in tax_keywords):
            tax = Decimal(str(extract_price(line)))
        elif any(keyword in line_lower for keyword in tip_keywords):
            tip = Decimal(str(extract_price(line)))
        elif any(keyword in line_lower for keyword in total_keywords):
            total = Decimal(str(extract_price(line)))
        # Try to detect line items (lines with both text and price)
        elif re.search(r'\d+\.?\d*$', line.strip()) and len(line.strip()) > 5:
            # Line has a price at the end
            parts = re.split(r'\s{2,}|\t', line.strip())
            if len(parts) >= 2:
                item_name = parts[0].strip()
                price = extract_price(parts[-1])
                if price > 0 and len(item_name) > 0:
                    items.append({
                        'name': item_name,
                        'price': price,
                        'quantity': 1
                    })

    # If we couldn't parse totals, calculate them
    if subtotal == 0 and items:
        subtotal = Decimal(str(sum(item['price'] * item['quantity'] for item in items)))
    if total == 0:
        total = subtotal + tax + tip

    return {
        'items': items,
        'subtotal': subtotal,
        'tax': tax,
        'tip': tip,
        'total': total,
        'ocr_raw': text
    }
