import torch
import torch.nn as nn
import torchvision.models as models
import os
from torchvision import datasets, transforms
from torch.utils.data import DataLoader
import torch.optim as optim
from PIL import Image, ImageDraw, ImageFont

fonts = ['Anton-Regular','Antonio[wght]','AntonSC-Regular','ArchivoBlack-Regular','Arvo-Bold','Arvo-Italic','Arvo-Regular','Bitter-Italic[wght]','Bitter[wght]','CairoPlay[slnt,wght]','Cairo[slnt,wght]','CinzelDecorative-Bold','CinzelDecorative-Regular','Cinzel[wght]','DejaVuMathTeXGyre','DejaVuSans-Bold','DejaVuSans-BoldOblique','DejaVuSans-ExtraLight','DejaVuSans-Oblique','DejaVuSans','DejaVuSansCondensed-Bold','DejaVuSansCondensed-BoldOblique','DejaVuSansCondensed-Oblique','DejaVuSansCondensed','DejaVuSansMono-Bold','DejaVuSansMono-BoldOblique','DejaVuSansMono-Oblique','DejaVuSansMono','DejaVuSerif-Bold','DejaVuSerif-BoldItalic','DejaVuSerif-Italic','DejaVuSerif','DejaVuSerifCondensed-Bold','DejaVuSerifCondensed-BoldItalic','DejaVuSerifCondensed-Italic','DejaVuSerifCondensed','Dosis[wght]','FiraSans-Bold','FiraSans-Italic','FiraSans-Regular','FiraSansCondensed-Bold','FiraSansCondensed-Italic','FiraSansCondensed-Regular','FiraSansExtraCondensed-Bold','FiraSansExtraCondensed-Italic','FiraSansExtraCondensed-Regular','Karla-Italic[wght]','KarlaTamilInclined-Bold','KarlaTamilInclined-Regular','KarlaTamilUpright-Bold','KarlaTamilUpright-Regular','Karla[wght]','Khand-Bold','Khand-Regular','Lato-Bold','Lato-Italic','Lato-Regular','LibreBaskerville-Bold','LibreBaskerville-Italic','LibreBaskerville-Regular','Merriweather-Bold','Merriweather-Italic','Merriweather-Regular','MerriweatherSans-Italic[wght]','MerriweatherSans[wght]','Montserrat-Italic[wght]','MontserratAlternates-Bold','MontserratAlternates-Italic','MontserratAlternates-Regular','MontserratSubrayada-Bold','MontserratSubrayada-Regular','Montserrat[wght]','NotoSans-Italic[wdth,wght]','NotoSansArabic[wdth,wght]','NotoSansBengali[wdth,wght]','NotoSansDevanagari[wdth,wght]','NotoSansDisplay-Italic[wdth,wght]','NotoSansDisplay[wdth,wght]','NotoSansDuployan-Bold','NotoSansDuployan-Regular','NotoSansGujaratiUI-Bold','NotoSansGujaratiUI-Regular','NotoSansGujarati[wdth,wght]','NotoSansHebrew[wdth,wght]','NotoSansJP[wght]','NotoSansKannada[wdth,wght]','NotoSansKR[wght]','NotoSansMalayalam[wdth,wght]','NotoSansMono[wdth,wght]','NotoSansTamilSupplement-Regular','NotoSansTamil[wdth,wght]','NotoSansTelugu[wdth,wght]','NotoSansThaiLooped-Bold','NotoSansThaiLooped-Regular','NotoSansThai[wdth,wght]','NotoSans[wdth,wght]','NotoSerif-Italic[wdth,wght]','NotoSerifBengali[wdth,wght]','NotoSerifDevanagari[wdth,wght]','NotoSerifDisplay-Italic[wdth,wght]','NotoSerifDisplay[wdth,wght]','NotoSerifGujarati[wght]','NotoSerifHebrew[wdth,wght]','NotoSerifJP[wght]','NotoSerifKannada[wght]','NotoSerifKR[wght]','NotoSerifMalayalam[wght]','NotoSerifTamil-Italic[wdth,wght]','NotoSerifTamil[wdth,wght]','NotoSerifThai[wdth,wght]','NotoSerif[wdth,wght]','OpenSans-Italic[wdth,wght]','OpenSansCondensed-Italic[wght]','OpenSansCondensed[wght]','OpenSansHebrew-Bold','OpenSansHebrew-Italic','OpenSansHebrew-Regular','OpenSans[wdth,wght]','PlayfairDisplay-Italic[wght]','PlayfairDisplaySC-Bold','PlayfairDisplaySC-Italic','PlayfairDisplaySC-Regular','PlayfairDisplay[wght]','Poppins-Bold','Poppins-Italic','Poppins-Regular','Quicksand[wght]','Rakkas-Regular','Raleway-Italic[wght]','RalewayDots-Regular','Raleway[wght]','Roboto-Italic[wdth,wght]','RobotoCondensed-Italic[wght]','RobotoCondensed[wght]','RobotoFlex[GRAD,XOPQ,XTRA,YOPQ,YTAS,YTDE,YTFI,YTLC,YTUC,opsz,slnt,wdth,wght]','RobotoMono-Italic[wght]','RobotoMono[wght]','RobotoSerif-Italic[GRAD,opsz,wdth,wght]','RobotoSerif[GRAD,opsz,wdth,wght]','RobotoSlab[wght]','Roboto[wdth,wght]','Sarabun-Bold','Sarabun-Italic','Sarabun-Regular','Satisfy-Regular','Sora[wght]','Srisakdi-Bold','Srisakdi-Regular','Ubuntu-Bold','Ubuntu-Italic','Ubuntu-Regular','UbuntuCondensed-Regular','UbuntuMono-Bold','UbuntuMono-Italic','UbuntuMono-Regular','UbuntuSans-Italic[wdth,wght]','UbuntuSansMono-Italic[wght]','UbuntuSansMono[wght]','UbuntuSans[wdth,wght]','VarelaRound-Regular']

# Define the model class
class DeepFontModel(nn.Module):
    def __init__(self, num_fonts):
        super(DeepFontModel, self).__init__()
        self.base_model = models.resnet50(weights='IMAGENET1K_V1')  # Pretrained ResNet model
        self.base_model.fc = nn.Linear(self.base_model.fc.in_features, num_fonts)  # Only fonts as output

    def forward(self, x):
        return self.base_model(x)

# Function to load dataset with custom logic
def create_dataset(data_dir, transform):
    class FontDataset(datasets.ImageFolder):
        def __init__(self, root, transform=None):
            super().__init__(root, transform)
            self.fonts = []
            self.font_to_idx = {}  # Dictionary to map font names to numeric labels
            self.font_label_counter = 0

            for path, _ in self.samples:
                # Folder name is font
                folder_name = os.path.basename(os.path.dirname(path))
                font_name = folder_name  # Extract font from folder

                # Map font to index
                if font_name not in self.font_to_idx:
                    self.font_to_idx[font_name] = self.font_label_counter
                    self.font_label_counter += 1

                self.fonts.append(self.font_to_idx[font_name])

        def __getitem__(self, index):
            img, _ = super().__getitem__(index)
            font_label = torch.tensor(self.fonts[index], dtype=torch.long)  # Convert font label to tensor
            return img, font_label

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

    for epoch in range(num_epochs):
        print(f"Epoch [{epoch+1}/{num_epochs}], in progress..")
        model.train()
        running_loss = 0.0

        for inputs, font_labels in dataloader:
            optimizer.zero_grad()
            outputs = model(inputs)

            # Calculate the loss
            loss = criterion(outputs, font_labels)

            loss.backward()
            optimizer.step()

            running_loss += loss.item()

        print(f"Epoch [{epoch+1}/{num_epochs}], Loss: {running_loss/len(dataloader):.4f}")
        save_path = utils.build_path(data_dir, f'font_only_model_epoch_{epoch+1}.pth')
        torch.save(model.state_dict(), save_path)
        print(f"Model saved to {save_path}")

    # Save the trained model
    save_path = utils.build_path(data_dir, 'font_only_model.pth')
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
    total = 0

    with torch.no_grad():
        for inputs, font_labels in dataloader:
            outputs = model(inputs)
            _, predicted_fonts = torch.max(outputs, 1)

            total += font_labels.size(0)
            correct_font += (predicted_fonts == font_labels).sum().item()

    print(f'Font Accuracy: {100 * correct_font / total:.2f}%')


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
    
    idx = torch.argmax(output[:, :], dim=1).item()
    font_name = fonts[idx]
    return font_name

# Example usage
import lib.utils as utils
data_directory = utils.build_path(utils.get_root(), 'server', 'resources', 'files', 'fonts', 'dataset')
mdl = utils.build_path(data_directory, 'font_only_model.pth')
im = utils.build_path(data_directory,  'LibreBaskerville-Italic', 'latin_67.png')
num_fonts = len(fonts)  # Update based on actual font count

model = DeepFontModel(num_fonts=num_fonts)
model.load_state_dict(torch.load(mdl))
#train_model(model, data_directory, num_epochs=10, batch_size=32)
font_name = predict_font_style(im, model)
print(f'Predicted font: {font_name}')
#evaluate_model(model, data_directory)
