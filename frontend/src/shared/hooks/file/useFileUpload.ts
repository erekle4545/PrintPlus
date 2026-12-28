// hooks/useFileUpload.ts
import { useState, useCallback, useRef } from 'react';
import { axiosInstance } from '@/shared/hooks/useHttp';
import { useLanguage } from '@/context/LanguageContext';
import { toast } from 'react-toastify';

export interface UploadedFile {
    file_id: number;
    url?: string;
    name: string;
    quantity?: number;
    cover_type?: string;
}

export const useFileUpload = () => {
    const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
    const [isDeleting, setIsDeleting] = useState<boolean>(false);
    const hasProcessedFiles = useRef(false);
    const { t } = useLanguage();

    // fileable add (FileUploader onComplete)
    const addFiles = useCallback((files: UploadedFile[]) => {
        setUploadedFiles(files);
    }, []);

    // delete from  backend
    const deleteFile = useCallback(async (fileId: number, index: number) => {
        setIsDeleting(true);

        try {
            const response = await axiosInstance.delete(`/image/${fileId}`);


            if (response.status === 204 || response.data.success) {
                //  local state
                setUploadedFiles(prev => prev.filter((_, i) => i !== index));
                toast.success(t('upload.removed'));
                return true;
            }
        } catch (error: any) {
            console.error('❌ Delete error:', error);
            toast.error(t('upload.error.remove'));
            return false;
        } finally {
            setIsDeleting(false);
        }
    }, [t]);

    //delete
    const clearFiles = useCallback(() => {
        setUploadedFiles([]);
    }, []);

    //  cover_id  cover_type arrays
    const getCoverData = useCallback(() => {
        const cover_ids = uploadedFiles.map(f => f.file_id);
        const cover_types = uploadedFiles.map(f => f.cover_type || 'image');
        const quantity = uploadedFiles.map(f => f.quantity || 1);

        return {
            cover_ids: cover_ids.length > 0 ? cover_ids : undefined,
            cover_types: cover_types.length > 0 ? cover_types : undefined,
            cover_quantity: quantity.length > 0 ? quantity : undefined,
            uploaded_file: uploadedFiles.length > 0
                ? JSON.stringify(uploadedFiles)
                : undefined,
        };
    }, [uploadedFiles]);

    // FileUploader onComplete
    const handleFileUploadComplete = (items: any[]) => {
        if (hasProcessedFiles.current) {
            return;
        }

        const files = items
            .filter(item => item.status === 'done' && item.uploadedFileId)
            .map(item => ({
                file_id: item.uploadedFileId,
                url: item.response?.url || item.response?.data?.url || '',
                name: item.name || 'file',
                quantity: item.quantity || 1,
                cover_type: 'image'
            }));

        if (files.length > 0) {
            hasProcessedFiles.current = true;
            addFiles(files);
            toast.success(t('files_uploaded_count' ));
        }
    };

    // FileUploader onError
    const handleFileUploadError = (items: any[]) => {
        console.error("❌ Upload error:", items);
        toast.error(t('file_upload_error'));
    };

    const handleRemoveFile = async (fileId: number, index: number) => {
        const success = await deleteFile(fileId, index);

        if (success && uploadedFiles.length === 1) {
            hasProcessedFiles.current = false;
        }
    };

    return {
        uploadedFiles,
        addFiles,
        deleteFile,
        clearFiles,
        getCoverData,
        isDeleting,
        handleFileUploadComplete,
        handleFileUploadError,
        handleRemoveFile,
    };
};