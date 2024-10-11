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

# Function to load dataset with custom logic
def create_dataset(data_dir, transform):
    class FontDataset(datasets.ImageFolder):
        def __init__(self, root, transform=None):
            super().__init__(root, transform)
            self.fonts = []
            self.chars = []
            self.font_to_idx = {}  # Dictionary to map font names to numeric labels
            self.char_to_idx = {}  # Dictionary to map characters to numeric labels
            self.font_label_counter = 0
            self.char_label_counter = 0

            for path, _ in self.samples:
                # Folder name is font, file name is script_character.png
                folder_name = os.path.basename(os.path.dirname(path))
                file_name = os.path.basename(path)
                font_name = folder_name  # Extract font from folder
                script, char = file_name.split('_', 1)[0], file_name.split('_', 1)[1].split('.')[0]

                # Map font and char to index
                if font_name not in self.font_to_idx:
                    self.font_to_idx[font_name] = self.font_label_counter
                    self.font_label_counter += 1

                if char not in self.char_to_idx:
                    self.char_to_idx[char] = self.char_label_counter
                    self.char_label_counter += 1

                self.fonts.append(self.font_to_idx[font_name])
                self.chars.append(self.char_to_idx[char])

        def __getitem__(self, index):
            img, _ = super().__getitem__(index)
            font_label = torch.tensor(self.fonts[index], dtype=torch.long)  # Convert font label to tensor
            char_label = torch.tensor(self.chars[index], dtype=torch.long)  # Convert char label to tensor
            return img, font_label, char_label

    return FontDataset(data_dir, transform)

# Training function
def train_model(model, data_dir, num_epochs=10, batch_size=32, learning_rate=0.001):
    transform = transforms.Compose([
        transforms.Resize((224, 224)),  # ResNet input size
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.5], std=[0.5]),
    ])

    dataset = create_dataset(data_dir, transform)
    dataloader = DataLoader(dataset, batch_size=batch_size, shuffle=True)

    criterion = nn.CrossEntropyLoss()
    optimizer = optim.Adam(model.parameters(), lr=learning_rate)

    num_fonts = len(dataset.font_to_idx)
    num_chars = len(dataset.char_to_idx)

    for epoch in range(num_epochs):
        print(f"{utils.get_now()} - Epoch [{epoch+1}/{num_epochs}], in progress..")
        model.train()
        running_loss = 0.0

        for inputs, font_labels, char_labels in dataloader:
            optimizer.zero_grad()
            outputs = model(inputs)

            # Split output for font and char prediction
            font_outputs = outputs[:, :num_fonts]  # First part for font prediction
            char_outputs = outputs[:, num_fonts:]  # Second part for char prediction

            # Calculate the loss
            font_loss = criterion(font_outputs, font_labels)
            char_loss = criterion(char_outputs, char_labels)
            loss = font_loss + char_loss

            loss.backward()
            optimizer.step()

            running_loss += loss.item()

        print(f"{utils.get_now()} - Epoch [{epoch+1}/{num_epochs}], Loss: {running_loss/len(dataloader):.4f}")
        save_path = utils.build_path(data_dir, f'font_model_epoch_{epoch+1}.pth')
        torch.save(model.state_dict(), save_path)
        print(f"Model saved to {save_path}")

    # Save the trained model
    save_path = utils.build_path(data_dir, 'font_model.pth')
    torch.save(model.state_dict(), save_path)
    print(f"Model saved to {save_path}")

# Evaluation function
def evaluate_model(model, data_dir):
    transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.5], std=[0.5]),
    ])

    dataset = create_dataset(data_dir, transform)
    dataloader = DataLoader(dataset, batch_size=32, shuffle=False)

    model.eval()
    correct_font = 0
    correct_char = 0
    total = 0

    with torch.no_grad():
        for inputs, font_labels, char_labels in dataloader:
            outputs = model(inputs)
            font_outputs = outputs[:, :len(dataset.font_to_idx)]
            char_outputs = outputs[:, len(dataset.font_to_idx):]

            _, predicted_fonts = torch.max(font_outputs, 1)
            _, predicted_chars = torch.max(char_outputs, 1)

            total += font_labels.size(0)
            correct_font += (predicted_fonts == font_labels).sum().item()
            correct_char += (predicted_chars == char_labels).sum().item()

    print(f'Font Accuracy: {100 * correct_font / total:.2f}%')
    print(f'Character Accuracy: {100 * correct_char / total:.2f}%')



# Example usage
import lib.utils as utils
data_directory = utils.build_path(utils.get_root(), 'server', 'resources', 'files', 'fonts', 'dataset')
num_fonts = 160 # Update based on actual font count
num_chars = 17*52  # Assume all Latin characters (A-Z, a-z) - adjust based on your script

model = DeepFontModel(num_fonts=num_fonts, num_chars=num_chars)
train_model(model, data_directory, num_epochs=10, batch_size=32)
evaluate_model(model, data_directory)
