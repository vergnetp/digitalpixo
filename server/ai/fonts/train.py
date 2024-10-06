import torch
import torch.nn as nn
import torchvision.models as models
import os
from torchvision import datasets, transforms
from torch.utils.data import DataLoader
import torch.optim as optim
import numpy as np

class DeepFontModel(nn.Module):
    def __init__(self, num_classes=3, num_fonts=10):  # Assuming 3 styles, 10 font names
        super(DeepFontModel, self).__init__()
        self.base_model = models.resnet50(weights='IMAGENET1K_V1')  # Pretrained on ImageNet
        self.base_model.fc = nn.Linear(self.base_model.fc.in_features, num_classes + num_fonts)  # Output classes

    def forward(self, x):
        return self.base_model(x)

# Example usage
model = DeepFontModel(num_classes=3, num_fonts=10)  # Normal, Bold, Italic, and 10 font names




def create_dataset(data_dir):
    # Use a custom dataset to manage multi-output
    class FontDataset(datasets.ImageFolder):
        def __init__(self, root, transform=None):
            super().__init__(root, transform)
            self.fonts = []
            self.styles = []
            for _, label in self.imgs:
                filename = os.path.basename(label)
                font_name, style, _ = filename.split('_')
                self.fonts.append(font_name)
                self.styles.append(style)

        def __getitem__(self, index):
            img, label = super().__getitem__(index)
            font_label = self.fonts[index]
            style_label = self.styles[index]
            return img, label, font_label, style_label
    
    return FontDataset(data_dir, transform=transform)

def train_model(model, data_dir, num_epochs=10, batch_size=32, learning_rate=0.001):
    # Data transformations
    transform = transforms.Compose([
        transforms.Resize((224, 224)),  # Resize images to match ResNet input size
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.5], std=[0.5]),  # Normalize grayscale images
    ])

    # Load dataset
    dataset = create_dataset(data_dir)
    dataloader = DataLoader(dataset, batch_size=batch_size, shuffle=True)

    criterion = nn.CrossEntropyLoss()  # Loss function
    optimizer = optim.Adam(model.parameters(), lr=learning_rate)  # Optimizer

    # Training loop
    for epoch in range(num_epochs):
        model.train()  # Set model to training mode
        running_loss = 0.0

        for inputs, labels, font_labels, style_labels in dataloader:
            optimizer.zero_grad()  # Zero the gradients
            outputs = model(inputs)  # Forward pass
            # Calculate loss for style and font separately
            style_loss = criterion(outputs[:, :3], style_labels)  # First 3 for style
            font_loss = criterion(outputs[:, 3:], font_labels)  # Rest for font names
            loss = style_loss + font_loss  # Total loss
            loss.backward()  # Backward pass
            optimizer.step()  # Optimize weights

            running_loss += loss.item()

        print(f"Epoch [{epoch+1}/{num_epochs}], Loss: {running_loss/len(dataloader):.4f}")

# Example usage
train_model(model, 'path/to/output_images')


def evaluate_model(model, data_dir):
    transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.5], std=[0.5]),
    ])
    
    dataset = create_dataset(data_dir)
    dataloader = DataLoader(dataset, batch_size=32, shuffle=False)

    model.eval()  # Set model to evaluation mode
    correct_style = 0
    correct_font = 0
    total = 0

    with torch.no_grad():
        for inputs, labels, font_labels, style_labels in dataloader:
            outputs = model(inputs)
            _, predicted_style = torch.max(outputs[:, :3], 1)  # Get style predictions
            _, predicted_font = torch.max(outputs[:, 3:], 1)  # Get font predictions
            total += labels.size(0)
            correct_style += (predicted_style == style_labels).sum().item()
            correct_font += (predicted_font == font_labels).sum().item()

    print(f'Font Accuracy: {100 * correct_font / total:.2f}%')
    print(f'Style Accuracy: {100 * correct_style / total:.2f}%')

# Example usage
evaluate_model(model, 'path/to/validation_images')
