
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import api from "../config/api";

const getFileUrl = (url) => (url ? new URL(url, api.defaults.baseURL).href : "");

function FileUpload() {
  const [uploadedImage, setUploadedImage] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm();

  const selectedFile = watch("file");

  useEffect(() => {
    let isActive = true;

    api
      .get("/upload")
      .then((response) => {
        if (!isActive) {
          return;
        }

        const files = Array.isArray(response.data) ? response.data : [];
        setUploadedFiles(
          files.map((file) => ({
            filename: file.filename,
            name: file.originalname,
            url: getFileUrl(file.url),
            type: file.type || "",
          }))
        );
        const latestImage = files.find((file) =>
          file.type?.startsWith("image/")
        );
        setUploadedImage(latestImage?.url || "");
      })
      .catch((error) => {
        console.error("Upload history error:", error);
        if (isActive) {
          setHistoryError(
            error.response?.data?.message || "Unable to load upload history."
          );
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoadingHistory(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const onSubmit = async (data) => {
    const originalName = data.file[0].name;
    const fileType = data.file[0].type;
    const formData = new FormData();
    formData.append("file", data.file[0]);

    try {
      const response = await api.post("/upload", formData);

      alert(response.data.message || "File uploaded successfully!");

      const file = response.data.file;

      setUploadedImage(fileType.startsWith("image/") ? file?.url || "" : "");
      setHistoryError("");
      setUploadedFiles((previous) => [
        {
          filename: file?.filename,
          name: file?.originalname || file?.name || originalName,
          url: getFileUrl(file?.url),
          type: file?.type || fileType,
        },
        ...previous,
      ]);

      reset();
    } catch (error) {
      console.error("Upload Error:", error);
      const message =
        error.response?.data?.message ||
        (error.request
          ? "Unable to reach the backend at http://localhost:3000. Please start the backend and try again."
          : "File upload failed");
      alert(message);
    }
  };

  return (
    <div className="upload-page">
      <div className="upload-heading">
        <div>
          <h1>File Management</h1>
          <p>Upload and manage your important documents.</p>
        </div>
        <div className="upload-badge">Secure Upload</div>
      </div>

      <div className="upload-card">
        <div className="upload-symbol">⇧</div>
        <h2>Upload Your Files</h2>
        <p>Choose a document or image from your device.</p>

        <form onSubmit={handleSubmit(onSubmit)}>
          <label className="file-input-label">
            <span>Choose File</span>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              {...register("file", {
                required: "Please select a file",
                validate: {
                  fileSize: (files) =>
                    files[0]?.size <= 2 * 1024 * 1024 ||
                    "File size must not exceed 2 MB",
                  fileType: (files) =>
                    ["image/jpeg", "image/png", "application/pdf"].includes(
                      files[0]?.type
                    ) || "Only JPG, JPEG, PNG and PDF files are allowed",
                },
              })}
            />
          </label>

          {selectedFile?.[0] && (
            <p className="selected-file">
              Selected: {selectedFile[0].name}
            </p>
          )}

          {errors.file && (
            <p className="upload-error">{errors.file.message}</p>
          )}

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Uploading..." : "Upload File"}
          </button>
        </form>

        <small>Supported formats: JPG, JPEG, PNG, PDF · Maximum 2 MB</small>
      </div>

      {uploadedImage && (
        <div className="uploaded-preview">
          <h3>Latest Uploaded Image</h3>
          <img src={uploadedImage} alt="Uploaded file preview" />
        </div>
      )}

      <div className="uploaded-list-card">
        <div className="upload-history-heading">
          <div>
            <h3>Recent Uploads</h3>
            <p>Your files stay here after you refresh.</p>
          </div>
          <span>{uploadedFiles.length} files</span>
        </div>

        {historyError ? (
          <p className="upload-error" role="alert">
            {historyError}
          </p>
        ) : isLoadingHistory ? (
          <p className="empty-upload">Loading your files...</p>
        ) : uploadedFiles.length === 0 ? (
          <p className="empty-upload">Your uploaded files will appear here.</p>
        ) : (
          uploadedFiles.map((file, index) => (
            <div
              className="uploaded-file"
              key={file.filename || `${file.name}-${index}`}
            >
              <span className="file-icon">▤</span>
              <div className="file-details">
                <strong>{file.name}</strong>
                <small>{file.type || "Document"}</small>
              </div>
              {file.url && (
                <a href={file.url} target="_blank" rel="noreferrer">
                  View
                </a>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default FileUpload;
