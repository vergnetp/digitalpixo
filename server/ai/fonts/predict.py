import torch, os
from PIL import Image, ImageDraw, ImageFont
import torchvision.transforms as transforms

import lib.utils as utils

target_dir = utils.build_path(utils.get_root(), 'server', 'resources', 'files', 'fonts')
font_paths = []
for root, dirs, files in os.walk(target_dir):
    for file in files:
        if (file.endswith('.ttf') or file.endswith('.otf')):            
            font_paths.append(file)


print('Hi')
import torch
import torch.nn as nn
import torchvision.models as models
import os
from torchvision import datasets, transforms
from torch.utils.data import DataLoader
import torch.optim as optim

# Define the model class
class DeepFontModel(nn.Module):
    def __init__(self, num_fonts, num_chars):
        super(DeepFontModel, self).__init__()
        self.base_model = models.resnet50(weights='IMAGENET1K_V1')  # Pretrained ResNet model
        self.base_model.fc = nn.Linear(self.base_model.fc.in_features, num_fonts + num_chars)  # Fonts + Characters as output

    def forward(self, x):
        return self.base_model(x)


data_directory = utils.build_path(utils.get_root(), 'server', 'resources', 'files', 'fonts', 'dataset')
im = utils.build_path(data_directory,  'download.png')
mdl = utils.build_path(data_directory, 'font_model.pth')
num_fonts = 160 # Update based on actual font count
num_chars = 17*52  # Assume all Latin characters (A-Z, a-z) - adjust based on your script

model = DeepFontModel(num_fonts=num_fonts, num_chars=num_chars)
model.load_state_dict(torch.load(mdl))
model.eval()  # Set the model to evaluation mode


print('Model loaded')

# List of font names and styles
font_names = ['Arial', 'Times New Roman', 'Courier', 'Verdana', 'Helvetica', 'Georgia', 'Comic Sans MS', 'Impact', 'Trebuchet MS', 'Palatino Linotype']
styles = ['normal', 'bold', 'italic']


def predict_font_style(image_path, model):
    # Preprocessing transformations
    transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.5], std=[0.5]),
    ])
    
    # Load and preprocess image
    image = Image.open(image_path).convert('RGB')
    image_tensor = transform(image).unsqueeze(0)  # Add batch dimension
    
    # Forward pass through the model
    with torch.no_grad():
        output = model(image_tensor)
    
    print('Size:')
    idx = torch.argmax(output[:, :], dim=1).item()
    print(font_paths[idx])
    return

    # Predict font style (first 3 outputs) and font name (remaining outputs)
    predicted_style_idx = torch.argmax(output[:, :3], dim=1).item()
    predicted_font_idx = torch.argmax(output[:, 3:], dim=1).item()
    
    predicted_style = styles[predicted_style_idx]
    predicted_font = font_names[predicted_font_idx]
    
    return predicted_font, predicted_style

# Example usage:
predicted_font, predicted_style = predict_font_style(im, model)
print(f"Predicted font: {predicted_font}, Predicted style: {predicted_style}")

def write_with_predicted_font(text, predicted_font, predicted_style, output_image_path):
    # Map font names to corresponding .ttf file paths (provide actual paths on your system)
    font_files = {
        'Arial': '/path/to/Arial.ttf',
        'Times New Roman': '/path/to/TimesNewRoman.ttf',
        'Courier': '/path/to/Courier.ttf',
        'Verdana': '/path/to/Verdana.ttf',
        'Helvetica': '/path/to/Helvetica.ttf',
        'Georgia': '/path/to/Georgia.ttf',
        'Comic Sans MS': '/path/to/ComicSansMS.ttf',
        'Impact': '/path/to/Impact.ttf',
        'Trebuchet MS': '/path/to/TrebuchetMS.ttf',
        'Palatino Linotype': '/path/to/PalatinoLinotype.ttf'
    }

    font_path = font_files.get(predicted_font, '/path/to/default/font.ttf')  # Default fallback font
    
    # Adjust font size and load the font with PIL's ImageFont
    font_size = 32
    font_style = ImageFont.truetype(font_path, font_size)
    
    # Create a new blank image
    image = Image.new('RGB', (400, 200), color=(255, 255, 255))  # White background
    draw = ImageDraw.Draw(image)
    
    # Add text with predicted style (italic/bold if applicable)
    if predicted_style == 'italic':
        font_style = ImageFont.truetype(font_path, font_size, layout_engine=ImageFont.LAYOUT_RAQM)
    elif predicted_style == 'bold':
        # Simulate bold by drawing the text multiple times at a slight offset
        draw.text((10, 50), text, font=font_style, fill=(0, 0, 0))
        draw.text((11, 51), text, font=font_style, fill=(0, 0, 0))
    else:
        draw.text((10, 50), text, font=font_style, fill=(0, 0, 0))

    # Save the new image
    image.save(output_image_path)
    print(f"Image with predicted font and style saved to {output_image_path}")

# Example usage:
write_with_predicted_font("Hello, World!", predicted_font, predicted_style, "output_image.png")

def complete_font_prediction_and_render(input_image_path, text, output_image_path):
    # Predict font and style from the image
    predicted_font, predicted_style = predict_font_style(input_image_path, model)
    
    # Write text with predicted font and style on a new image
    #write_with_predicted_font(text, predicted_font, predicted_style, output_image_path)

# Example usage:
#complete_font_prediction_and_render('path/to/your/input_image.png', "Hello, World!", "output_image.png")
