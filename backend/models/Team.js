const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Team name is required'],
      trim: true,
      maxlength: [60, 'Team name cannot exceed 60 characters'],
    },
    hackathonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hackathon',
      required: true,
    },
    leader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    requiredSkills: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    joinRequests: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        status: {
          type: String,
          enum: ['pending', 'accepted', 'rejected'],
          default: 'pending',
        },
        requestedAt: {
          type: Date,
          default: Date.now,
        },
        message: {
          type: String,
          default: '',
        },
      },
    ],
    invitations: [{
      user: {type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
      status: {type:String,enum:['pending','accepted','rejected'],default:'pending'},
      createdAt: {type:Date,default:Date.now}
    }],
    chatMessages: [
      {
        sender: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        message: {
          type: String,
          required: true,
        },
        sentAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    archivedAt: {type:Date,default:null},
    isOpen: {
      type: Boolean,
      default: true, // Open to new members
    },
  },
  { timestamps: true }
);

teamSchema.index({hackathonId:1,members:1},{unique:true,partialFilterExpression:{'members.0':{$exists:true}}});
module.exports = mongoose.model('Team', teamSchema);
