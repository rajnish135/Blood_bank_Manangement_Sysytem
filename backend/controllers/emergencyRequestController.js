const emergencyRequestModel = require("../models/emergencyRequestModel");
const userModel = require("../models/userModel");
const {
  sendEmergencyRequestEmail,
  sendFollowUpEmail,
} = require("../services/emailService");

// ---------------------- Create Emergency Request ----------------------
const createEmergencyRequest = async (req, res) => {
  try {
    const user = req.user;
    const userData = await userModel.findById(user.userId);

    if (!userData) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    if (userData.role !== "organisation") {
      return res.status(403).json({ success: false, message: "Only organisations can create emergency requests" });
    }

    const emergencyRequest = new emergencyRequestModel({
      ...req.body,
      organisation: user.userId,
    });

    await emergencyRequest.save();

    await broadcastToEligibleDonors(emergencyRequest);

    return res.status(201).json({
      success: true,
      message: "Emergency request created and broadcasted successfully",
      emergencyRequest,
    });
  } 
  catch (error) {
    console.log("Error in creating emergency request:", error);
    return res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ---------------------- Broadcast to Donors (Fixed) ----------------------
const broadcastToEligibleDonors = async (emergencyRequest) => {
  try {
    let donorMatch = {};

    if (emergencyRequest.bloodGroup === "O-") {
      // Requester needs O- → only O- donors
      donorMatch = { bloodGroup: "O-" };
    } else {
      // Other groups → exact match OR O- universal donor
      donorMatch = {
        $or: [
          { bloodGroup: emergencyRequest.bloodGroup },
          { bloodGroup: "O-" }
        ]
      };
    }

    // Find all matching donors (only by blood group)
    const eligibleDonors = await userModel.find({
      role: "donor",
      emailVerified: true,
      ...donorMatch
    });

    // Attach eligible donors to the request
    emergencyRequest.eligibleDonors = eligibleDonors.map((donor) => ({
      donor: donor._id,
      notified: false,
      response: "pending",
      bloodGroup: donor.bloodGroup,
      isUniversal: donor.bloodGroup === "O-",
    }));

    await emergencyRequest.save();

    // Send emails
    for (let i = 0; i < emergencyRequest.eligibleDonors.length; i++) {
      const donorInfo = emergencyRequest.eligibleDonors[i];
      const donor = await userModel.findById(donorInfo.donor);

      if (donor?.email) {
        const emailSent = await sendEmergencyRequestEmail(donor, emergencyRequest);

        if (emailSent) {
          donorInfo.notified = true;
          donorInfo.notifiedAt = new Date();
          console.log(`✅ Email sent to ${donor.email}`);
        } else {
          console.log(`❌ Failed to send email to ${donor.email}`);
        }
      }
    }

    // Save after all updates
    emergencyRequest.broadcastSent = true;
    emergencyRequest.broadcastSentAt = new Date();
    emergencyRequest.notifiedCount = eligibleDonors.length;
    await emergencyRequest.save();

    console.log(`📢 Broadcast sent to ${eligibleDonors.length} donors`);
  } catch (error) {
    console.log("Error broadcasting:", error);
  }
};



// ---------------------- Mark as Fulfilled ----------------------
const markEmergencyRequestFulfilled = async (req, res) => {
  try {
    const user = req.user;
    const userData = await userModel.findById(user.userId);
    if (!userData || userData.role !== "organisation") {
      return res.status(403).json({ success: false, message: "Only organisations can mark requests as fulfilled" });
    }

    const { id } = req.params;
    const { notes } = req.body;

    const emergencyRequest = await emergencyRequestModel.findById(id);
    if (!emergencyRequest) return res.status(404).json({ success: false, message: "Not found" });
    if (String(emergencyRequest.organisation) !== String(user.userId)) {
      return res.status(403).json({ success: false, message: "Not your request" });
    }
    if (emergencyRequest.status === "fulfilled") {
      return res.status(400).json({ success: false, message: "Already fulfilled" });
    }

    emergencyRequest.status = "fulfilled";
    emergencyRequest.fulfilledAt = new Date();
    emergencyRequest.fulfilledBy = user.userId;
    emergencyRequest.fulfillmentNotes = notes || "";
    await emergencyRequest.save();

    await sendFollowUpNotifications(emergencyRequest);

    return res.status(200).json({
      success: true,
      message: "Marked as fulfilled, donors notified",
      emergencyRequest,
    });
  } catch (error) {
    console.log("Error fulfilling emergency:", error);
    return res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

const sendFollowUpNotifications = async (emergencyRequest) => {
  try {
    const notifiedDonors = (emergencyRequest.eligibleDonors || []).filter((d) => d.notified);
    for (const donorInfo of notifiedDonors) {
      const donor = await userModel.findById(donorInfo.donor);
      if (donor?.email) await sendFollowUpEmail(donor, emergencyRequest);
    }
    console.log(`Follow-up emails sent to ${notifiedDonors.length}`);
  } catch (error) {
    console.log("Error in follow-ups:", error);
  }
};

// Get all emergency requests for admin
const getAllEmergencyRequests = async (req, res) => {
  try {
    const user = req.user;
    
    // Fetch user data to check role
    const userData = await userModel.findById(user.userId);
    if (!userData) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }
    
    if (userData.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: "Only admins can view all emergency requests" 
      });
    }

    const emergencyRequests = await emergencyRequestModel.find()
      .populate('organisation', 'organisationName email phone')
      .populate('eligibleDonors.donor', 'name email phone bloodGroup city')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      emergencyRequests,
    });
  } catch (error) {
    console.log("Error in getting emergency requests: ", error);
    return res.status(500).json({ 
      success: false, 
      message: "Server error", 
      error: error.message 
    });
  }
};

// Get organisation's emergency requests
const getOrganisationEmergencyRequests = async (req, res) => {
  try {
    const user = req.user;
    
    // Fetch user data to check role
    const userData = await userModel.findById(user.userId);
    if (!userData) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }
    
    if (userData.role !== 'organisation') {
      return res.status(403).json({ 
        success: false, 
        message: "Only organisations can view their emergency requests" 
      });
    }

    const emergencyRequests = await emergencyRequestModel.find({ organisation: user.userId })
      .populate('eligibleDonors.donor', 'name email phone bloodGroup city')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      emergencyRequests,
    });
  } catch (error) {
    console.log("Error in getting organisation emergency requests: ", error);
    return res.status(500).json({ 
      success: false, 
      message: "Server error", 
      error: error.message 
    });
  }
};

// Admin cancel/block emergency request
const updateEmergencyRequestStatus = async (req, res) => {
  try {
    const user = req.user;
    const { id } = req.params;
    const { status, adminNotes } = req.body;
    
    // Fetch user data to check role
    const userData = await userModel.findById(user.userId);
    if (!userData) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }
    
    if (userData.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: "Only admins can update emergency request status" 
      });
    }

    if (!['cancelled', 'blocked'].includes(status)) {
      return res.status(400).json({ 
        success: false, 
        message: "Invalid status. Must be 'cancelled' or 'blocked'" 
      });
    }

    const emergencyRequest = await emergencyRequestModel.findById(id);
    if (!emergencyRequest) {
      return res.status(404).json({ 
        success: false, 
        message: "Emergency request not found" 
      });
    }

    emergencyRequest.status = status;
    emergencyRequest.adminNotes = adminNotes;
    
    if (status === 'cancelled') {
      emergencyRequest.cancelledBy = user.userId;
      emergencyRequest.cancelledAt = new Date();
    }

    await emergencyRequest.save();

    return res.status(200).json({
      success: true,
      message: `Emergency request ${status} successfully`,
      emergencyRequest,
    });
  } catch (error) {
    console.log("Error in updating emergency request status: ", error);
    return res.status(500).json({ 
      success: false, 
      message: "Server error", 
      error: error.message 
    });
  }
};

// Get emergency requests for donors
const getDonorEmergencyRequests = async (req, res) => {
  try {
    const user = req.user;
    
    // Fetch user data to check role
    const userData = await userModel.findById(user.userId);
    if (!userData) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }
    
    if (userData.role !== 'donor') {
      return res.status(403).json({ 
        success: false, 
        message: "Only donors can view emergency requests" 
      });
    }

    // Get active emergency requests that match donor's blood group or are universal (O-)
    const emergencyRequests = await emergencyRequestModel.find({
      status: 'active',
      $or: [
        { bloodGroup: userData.bloodGroup },
        { bloodGroup: 'O-' } // O- can donate to anyone
      ]
    })
      .populate('organisation', 'organisationName email phone address')
      .sort({ urgency: -1, createdAt: -1 }); // Sort by urgency first, then by date

    return res.status(200).json({
      success: true,
      emergencyRequests,
      donorBloodGroup: userData.bloodGroup,
    });
  } catch (error) {
    console.log("Error in getting donor emergency requests: ", error);
    return res.status(500).json({ 
      success: false, 
      message: "Server error", 
      error: error.message 
    });
  }
};

// Get emergency request statistics
const getEmergencyRequestStats = async (req, res) => {
  try {
    const user = req.user;
    
    // Fetch user data to check role
    const userData = await userModel.findById(user.userId);
    if (!userData) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }
    
    if (userData.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: "Only admins can view emergency request statistics" 
      });
    }

    const stats = await emergencyRequestModel.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    const totalRequests = await emergencyRequestModel.countDocuments();
    const activeRequests = await emergencyRequestModel.countDocuments({ status: 'active' });
    const fulfilledRequests = await emergencyRequestModel.countDocuments({ status: 'fulfilled' });

    const statsMap = {};
    stats.forEach(stat => {
      statsMap[stat._id] = stat.count;
    });

    return res.status(200).json({
      success: true,
      stats: {
        total: totalRequests,
        active: activeRequests,
        fulfilled: fulfilledRequests,
        cancelled: statsMap.cancelled || 0,
        blocked: statsMap.blocked || 0,
      }
    });
  } catch (error) {
    console.log("Error in getting emergency request stats: ", error);
    return res.status(500).json({ 
      success: false, 
      message: "Server error", 
      error: error.message 
    });
  }
};


// Delete emergency request (organisation only)
const deleteEmergencyRequest = async (req, res) => {
  try {
    const user = req.user;
    
    // Fetch user data to check role
    const userData = await userModel.findById(user.userId);
    if (!userData) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }
    
    // Only organisations can delete their own emergency requests
    if (userData.role !== 'organisation') {
      return res.status(403).json({ 
        success: false, 
        message: "Only organisations can delete emergency requests" 
      });
    }

    const { id } = req.params;

    const emergencyRequest = await emergencyRequestModel.findById(id);
    if (!emergencyRequest) {
      return res.status(404).json({ 
        success: false, 
        message: "Emergency request not found" 
      });
    }

    if (String(emergencyRequest.organisation) !== String(user.userId)) {
      return res.status(403).json({ 
        success: false, 
        message: "You can only delete your own emergency requests" 
      });
    }

    // Hard delete the emergency request
    await emergencyRequestModel.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Emergency request deleted successfully",
    });

  } 
  catch (error) {
    console.log("Error in deleting emergency request: ", error);
    return res.status(500).json({ 
      success: false, 
      message: "Server error", 
      error: error.message 
    });
  }
};

module.exports = {
  createEmergencyRequest,
  markEmergencyRequestFulfilled,
  getAllEmergencyRequests,
  getOrganisationEmergencyRequests,
  updateEmergencyRequestStatus,
  getEmergencyRequestStats,
  getDonorEmergencyRequests,
  deleteEmergencyRequest,
};