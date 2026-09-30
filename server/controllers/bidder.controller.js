import { validationResult } from "express-validator"
import Bidder from "../models/Bidder.js";
import { read } from "xlsx";
import { readEnv } from "openai/core.mjs";
import mongoose from "mongoose";
import notificationService from "../services/notification.service.js";
import erpService from '../services/erp.service.js';
// import { id } from "date-fns/locale";

export const registerBidder = async(req, res, next) =>{
    try {
        const errors = validationResult(req);

        if(!errors.isEmpty()) {
            return res.status(400).json({
                success:false,
                errors:errors.array()
            });
        }
        const {
            companyName,
            registrationNumber,
            taxId,
            type,
            contactInfo,
            primaryContact,
            certifications,
            financialInfo,
            categories
        } = req.body;

        // check if bidder already exists
        const existingBidder = await Bidder.findOne({
            $or :[
                { registrationNumber },
                { 'contactInfo.email': contactInfo?.email},
                { companyName}
            ]
        });

        if(existingBidder) {
            return res.status(400).json({
                success:false,
                message:'A bidder with this name, registration number, or email aleady exists'
            });
        }

        // Create Bidder
         let formattedCertifications = [];

         if(certifications && Array.isArray(certifications)) {
            formattedCertifications = certifications.map(cert => {
                // If it's already an object, return it

                if(typeof cert === 'object' && cert.type) {
                    return cert
                }

                // If it's a string, convert to object

                if(typeof cert === 'string') {
                    return {
                        type:cert,
                        number:'',
                        issuedBy: '',
                        issueDate:null,
                        expiryDate:null,
                        verified:false
                    }; 
                }
                return cert;
            })
         }

         let formattedCategories = [];

         if(categories && Array.isArray(categories)) {
            formattedCategories = categories.map(cat => {
                if(typeof cat === 'string') return cat;
                if(typeof cat === 'object' && cat.value) return cat.value;

                return cat;
            })
         }
        const bidder = await Bidder.create({
            companyName,
            registrationNumber,
            taxId,
            type,
            contactInfo,
            primaryContact,
            certifications: formattedCertifications || [],
            financialInfo,
            categories: formattedCategories || [],
            registrationDate: new Date(),
            registeredBy: req.user._id,
            user:req.user._id,
            status:'PENDING_VERIFICATION'
        });



            const erpCheck = await erpService.isSupplierApproved(primaryContact?.email);
            if (erpCheck.approved === false && erpCheck.reason?.includes('blacklisted')) {
            return res.status(400).json({
                success: false,
                message: `Supplier cannot be registered: ${erpCheck.reason}`,
            });
            }
// You can also auto-verify: if ERP status is APPROVED, auto-approve bidder.

        res.status(201).json({
            success:true,
            data:bidder,
            message: 'Bidder registered successfully. Pending verification.'
        });
    } catch (error) {
        console.error('Register bidder error', error);
    
        if(error.name === 'ValidationError'){
            const messages = Object.values(error.errors).map( err => err.message);
            return res.status(400).json({success: false, message: messages.join(', ')});
        }
        
        if(error.code === 11000) {
            return res.status(400).json({success:false, message: 'Duplicate entry found'}

            )};

            res.status(500).json({success:false, message:'Failed to register bidder'})
    }
}

// Get all bidders

export const getBidders = async(req,res)=>{
    try {
        const {search, status, type, page=1, limit=20} = req.query;
        const filter = {};

        if(search) {

            filter.$or = [
                { companyName: { $regex:search, $options: 'i'} },
                {registrationNumber:{ $regex:search, $options:'i'} },
                { 'primaryContact.email':{ $regex:search, $options:'i'} }
            ];
        }
            
            if(status) filter.status = status;
            if(type) filter.type = type;

            const total = await Bidder.countDocuments(filter);

            const bidders = await Bidder.find(filter)
            .select('companyName registrationNumber type status contactInfo primaryContact categories registrationDate')
            .sort({ createdAt: -1})
            .skip((page - 1) * limit )
            .limit(parseInt(limit));

            res.json({
                success:true,
                data:bidders,
                pagination:{
                    total,
                    page:parseInt(page),
                    totalPages: Math.ceil(total / limit )
                }
            });
        
        } catch (error) {
        console.error('Get bidders error:', error);
        res.status(500).json({success:false, message: 'Failed to fetch bidders'});
    }
};

// Get single bidder

export const getBidder = async(req,res)=>{
    try {
        
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(400).json({ success:false, message: 'Invalid bidder ID'});
        }

        const bidder = await Bidder.findById(req.params.id)
        .populate('registeredBy', 'fullName email');

          // Debug log

        if(!bidder){
            return res.status(404).json({ success:false, 
                message: 'Bidder not found'});
        }
        res.json({ success:true, data:bidder});
     } catch (error) {
        console.error('Get bidder error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch bidder'});
    }
};

//  Update bidder 

export const updateBidder = async (req, res)=>{
    try {
         if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(400).json({ success:false, message: 'Invalid bidder ID'});

        }

        const bidder = await Bidder.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators:true }
        );

        if(!bidder) {
            return res.status(404).json({ success:false, message: 'Bidder not found' })
        }
        res.json({success:true, data:bidder, message: 'Bidder updated successfully'
        });
    } catch (error) {
       console.error('Update bidder error:',error);
       res.status(500).json({success: false, message:'Failed to update bidder' });
    };
};

// Verify/Approve bidder

export const verifyBidder = async( req, res ) => {
    try {
        if(!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({success:false, message:'Invalid bidder ID' });
        }

        const bidder = await Bidder.findById(req.params.id);

        if(!bidder) {
            return res.status(404).json({ message:'Bidder not found' , success:false});
        }

        bidder.status = 'ACTIVE';
        bidder.auditTrail.push({
            action:'VERIFIED',
            user:req.user._id,
            timestamp:new Date(),
            details: { verifiedBy: req.user.fullName }
        });

        await bidder.save();

          const erpCheck = await erpService.isSupplierApproved(primaryContact?.email);
            if (erpCheck.approved === false && erpCheck.reason?.includes('blacklisted')) {
            return res.status(400).json({
                success: false,
                message: `Supplier cannot be registered: ${erpCheck.reason}`,
            });
            }
        // SEND VERIFICATION NOTIFICATION
        try {
            await notificationService.notifyBidderVerified(req.params.id);
            console.log('Verification email sent')
        } catch (error) {
            console.err('Verification email failed')
        }
        res.status({ success: true,
             data: bidder,
             message: 'Bidder verified and activated'
        });
    } catch (error) {
        console.error('Verify bidder error:', error);
        res.status(500).json({success:false, message:'Failed to verify bidder'});
    }
};

// Blacklist a bidder

export const blacklistBidder = async(req, res) => {
    try {
        const { reason } = req.body;

        if(!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid bidder ID' });
        }

        const bidder = await Bidder.findById(req.params.id);

        if(!bidder) {
            return res.status(404).json({ success: false, message: 'Bidder not found' });
        }
        bidder.status = 'BLACKLISTED';
        bidder.performanceHistory.blacklisted = true;
        bidder.performanceHistory.blacklistReason = reason;
        bidder.performanceHistory.blacklistedAt = new Date();
        bidder.performanceHistory.blacklistedBy = req.user._id;

        bidder.auditTrail.push({
            action: 'BLACKLISTD',
            user:req.user._id,
            timestamp: new Date(),
            details: { reason }
        });

        await bidder.save();

        res.json({ success: true, data: bidder, message: 'Bidder blacklisted'});
    } catch (error) {
        console.error('Blacklist bidder error:', error);
        res.status(500).json({success:false, message: 'Failed to blacklist bidder'});
    }
};

export const getMyBidderProfile = async( req, res ) =>{
    try {
        const userId = req.user._id;
        const userEmail = req.user.email;

        console.log('Finding bidder profile for:', userEmail);

        let bidder = await Bidder.findOne({ registeredBy: userId});
        if(!bidder) {
            bidder = await Bidder.findOne({ 'primaryContact.email': userEmail});
        };

        if(!bidder) {
            bidder = await Bidder.findOne({'contactInfo.email': userEmail})
        }

        if(!bidder) {
         return res.status(404).json({
            message: 'No bidder profile found for this user. please contact admin to register as a bidder.'
         })   
        };

        if(bidder.status !== 'ACTIVE') {
            return res.status(400).json({
                success:false,
                message:`Your bidder account is ${bidder.status}. Only Active bidders can submit bids.`
            })
        }
        res.json({
            success:true,
            data: {
                _id:bidder._id,
                companyName:bidder.companyName,
                registrationNumber:bidder.registrationNumber,
                status:bidder.status,
                contactInfo:bidder.contactInfo,
                primaryContact:bidder.primaryContact
            }
        })
    } catch (error) {
        console.error('Get my bidder profile error', error);
        res.status(500).json({ success: false, message:error.message})
    }
}

//  bidder statistics 

export const getBidderStats = async( req, res ) =>{
    try {
        const total = await Bidder.countDocuments();
        const active = await Bidder.countDocuments({ status: 'ACTIVE'});
        const pending = await Bidder.countDocuments({ status: 'PENDING_VERIFICATION'});
        const blacklisted = await Bidder.countDocuments({ status: 'BLACKLISTED'});

        const byType = await Bidder.aggregate([
            { $group: { _id: '$type', count: { $sum: 1 }}}
        ]);

        res.json({
            success:true,
            data: {
                total,
                active,
                pending,
                blacklisted,
                byType
            }
        });
    } catch (error) {
        
        console.error('Bidder stats error:', error);
        res.status(500).json({ success:false, message: 'Failed to get status' });
    }
}