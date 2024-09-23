export const isImage = (filename) => {
  if (!filename) return null;
  // Define allowed image extensions
  const imageExtensions = [
    "jpg",
    "jpeg",
    "png",
    "gif",
    "bmp",
    "svg",
    "webp",
    "tiff",
    "ico",
  ];

  // Get the file extension (convert to lowercase for case-insensitivity)
  const ext = filename.split(".").pop().toLowerCase();

  // Check if the extension is in the list of image extensions
  return imageExtensions.includes(ext);
};
