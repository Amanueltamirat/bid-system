import { v2 as cloudinary} from 'cloudinary';
import {CloudinaryStorage} from 'multer-storage-cloudinary';
import multer from 'multer';
import dotenv from 'dotenv';
import path from 'path'

dotenv.config();

cloudinary.config({
    cloud_name:process.env.CLOUDINARY_CLOUD_NAME,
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



const makeFileFilter = (allowedMimes = [], allowedExts = []) => {
  return (req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase();
    const ext = path.extname(file.originalname || '').toLowerCase();

    const mimeOK = allowedMimes.length === 0 || allowedMimes.includes(mime);
    const extOK  = allowedExts.length === 0 || allowedExts.includes(ext);

    // ✅ Accept if EITHER the MIME OR the extension matches
    if (mimeOK || extOK) {
      return cb(null, true);
    }

    console.warn(`❌ File rejected: name="${file.originalname}" mime="${mime}" ext="${ext}"`);
    cb(new Error(`File format not allowed: ${ext || mime}`), false);
  };
};

/* ── Bidder docs ── */
const bidderMimes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
  'image/png',
  'application/octet-stream', // ✅ accept generic binary — validated by extension
];
const bidderExts = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.jpg', '.jpeg', '.png'];

const bidderDocStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    const bidderId = req.user?._id?.toString() || 'unknown';
    return {
      folder: `hospital-bids/bidder-docs/${bidderId}`,
      resource_type: 'auto',
      public_id: `${Date.now()}-${file.originalname.replace(/\.[^.]+$/, '')}`,
    };
  },
});



/* ── Organizational docs ── */
const orgMimes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/jpeg',
  'image/png',
  'application/octet-stream',
];
const orgExts = [
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
  '.jpg', '.jpeg', '.png',
];

const orgDocStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => ({
    folder: 'hospital-bids/organizational',
    resource_type: 'auto',
    public_id: `${Date.now()}-${file.originalname.replace(/\.[^.]+$/, '')}`,
  }),
});

export const uploadOrgDocs = multer({
  storage: orgDocStorage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: makeFileFilter(orgMimes, orgExts),
});

export const uploadBidDoc = multer({
  storage: bidderDocStorage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: makeFileFilter(bidderMimes, bidderExts),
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