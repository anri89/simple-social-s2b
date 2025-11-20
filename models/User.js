const mongoose = require('mongoose');

const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({

  firstname: { type: String, required: true },
  
  lastname: { type: String, required: true },

  email: { type: String, required: true, unique: true },

  passwordHash: { type: String, required: true },

  isAdmin: { type: Boolean, default: false }
});


userSchema.methods.setPassword = async function (password) {
  const salt = await bcrypt.genSalt(10);
  this.passwordHash = await bcrypt.hash(password, salt);

};

userSchema.methods.validatePassword = async function (password) {

  return bcrypt.compare(password, this.passwordHash);
};

module.exports = mongoose.model('User', userSchema);
