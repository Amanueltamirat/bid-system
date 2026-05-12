import { v2 as cloudinary} from 'cloudinary';
import {CloudinaryStorage} from 'multer-storage-cloudinary';
import multer from 'multer';
import dotenv from 'dotenv';


dotenv.config();

cloudinary.config({
    cloud_name:process.env.CLOUDINARY_CLOUD_NAM,
    api_key:process.env.CLOUDINARY_API_KEY,
    api_secret:process.env.CLOUDINARY_API_SECRET
});

const tenderStorage = new CloudinaryStorage({
    cloudinary:cloudinary,
    params:{
        folder:'hospital-bids/tenders',
        allowed_formats:['pdf', 'doc', 'docx', 'xls', 'xlsx', 'jpg', 'jpeg', 'png'],
        resource_type:'raw',
        transformation:[{ quality: 'auto'}]
    }
});

const complianceStorage = new CloudinaryStorage({
    cloudinary:cloudinary,
    params: {
        folder:'hospital-bids/compliance',
    allowed_formats:['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png'],
    resource_type:'auto'
    }
})
const bidStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'hospital-bids/bids',
    allowed_formats: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'jpg', 'jpeg', 'png'],
    resource_type: 'raw',
    transformation: [{ quality: 'auto' }]
  }
});

const fileFilter = (req, file, cb) => {
  const allowedMimes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/png'
  ];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} is not allowed`), false);
  }
};

// Create multer instances
export const uploadBidDoc = multer({
  storage: bidStorage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

export const uploadTenderDoc = multer({
    storage:tenderStorage,
    fileFilter,
    limits: {fileSize: 10 * 1024 * 1024}
});

export const uploadComplianceDoc = multer({
    storage: complianceStorage,
    fileFilter,
    limits: { fileSize: 10 * 1024 * 1024}
});

export const deleteFromCloudinary = async (publicId) =>{
    try {
        const result = await cloudinary.uploader.destroy(publicId);
        return result
    } catch (error) {
        console.error('Cloudinary delete error', error)
    }
}

export const getCloudinaryUrl = (publicId, options = {}) => {

    return cloudinary.url(publicId, {
        secure:true,
        ...options
    })
}

export default cloudinary