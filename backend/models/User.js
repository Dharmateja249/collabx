const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const achievementSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  description: { type: String, default: '' },
  type:        { type: String, enum: ['hackathon_win', 'open_source', 'certification', 'project', 'award', 'other'], default: 'other' },
  date:        { type: Date },
  link:        { type: String, default: '' },
}, { _id: true });

const userSchema = new mongoose.Schema({
  name:         { type: String, required: [true, 'Name is required'], trim: true, maxlength: [50, 'Name cannot exceed 50 characters'] },
  email:        { type: String, required: [true, 'Email is required'], unique: true, lowercase: true },
  password:     { type: String, required: [true, 'Password is required'], minlength: [6, 'Password must be at least 6 characters'], select: false },
  bio:          { type: String, maxlength: [500, 'Bio cannot exceed 500 characters'], default: '' },
  skills:       { type: [String], default: [] },
  interests:    { type: [String], default: [] },
  availability: { type: String, enum: ['available', 'busy', 'open-to-offers'], default: 'available' },
  college:      { type: String, default: '' },
  github:       { type: String, default: '' },
  linkedin:     { type: String, default: '' },
  portfolio:    { type: String, default: '' },
  achievements: { type: [achievementSchema], default: [] },
  hackathonsParticipated: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Hackathon' }],
  teams:                  [{ type: mongoose.Schema.Types.ObjectId, ref: 'Team' }],
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);