import ast

# A mapping of type strings to actual Python types
TYPE_MAP = {
    "<class 'int'>": int,
    "<class 'float'>": float,
    "<class 'str'>": str,
    "<class 'bool'>": bool,
    "<class 'NoneType'>": type(None),
    "<class 'list'>": list,
    "<class 'dict'>": dict,
    "<class 'tuple'>": tuple,
}

def safe_deserialize(value: str, target_type: str):
    """
    Casts a serialized string value back to its original type based on the target_type string.
    
    Args:
        value (str): The serialized value.
        target_type (str): The string name of the type to cast the value to (e.g., "class <int>", "class <float>").
    
    Returns:
        The deserialized value in its original type, or the serialized version if deserialization failed.
    
    EXCEPTION SAFE
    """
    try:
        # Remove any extra spaces and make sure it matches the expected format
        target_type = target_type.strip()

        # Check if the target_type exists in the map
        if target_type not in TYPE_MAP:
            raise TypeError(f"Unsupported type for deserialization: {target_type}")
        
        # Get the actual type from the TYPE_MAP
        actual_type = TYPE_MAP[target_type]
        
        # Handle NoneType separately
        if actual_type is type(None):
            return None

        # Handle boolean conversion
        if actual_type is bool:
            lower_value = value.lower()
            if lower_value in ["true", "1"]:
                return True
            elif lower_value in ["false", "0"]:
                return False
            else:
                raise ValueError(f"Cannot convert {value} to a boolean.")
        
        # Use ast.literal_eval for basic types to safely evaluate
        try:
            return actual_type(ast.literal_eval(value))
        except (ValueError, SyntaxError):
            # Fallback to basic casting if ast.literal_eval fails
            return actual_type(value)
    except:
        return value
