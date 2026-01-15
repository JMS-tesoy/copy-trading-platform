import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import InputAdornment from '@mui/material/InputAdornment';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';

// Placeholder action - update this when you have the real Redux action
const updateMasterProfile = (accountId, data) => ({
  type: 'MASTERS/UPDATE_PROFILE',
  payload: { accountId, ...data }
});

const MasterProfileModal = ({ open, onClose, account }) => {
  const dispatch = useDispatch();
  const [formData, setFormData] = useState({
    name: account?.name || '', 
    description: '',
    performanceFee: 20,
    minDeposit: 100,
    isPublic: false
  });

  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData({ ...formData, [e.target.name]: value });
  };

  const handleSubmit = () => {
    dispatch(updateMasterProfile(account.id, formData));
    onClose();
    // Simple alert for now - replace with toast later
    alert("Profile Updated! Your signal is now visible on the Masters page.");
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 'bold' }}>
        Configure Signal Provider
      </DialogTitle>
      
      <DialogContent>
        <Alert severity="info" sx={{ mb: 3, mt: 1 }}>
          This information will be visible to potential copiers on the "Masters" page.
        </Alert>

        <TextField
          autoFocus
          margin="dense"
          name="name"
          label="Strategy Name"
          fullWidth
          variant="outlined"
          value={formData.name}
          onChange={handleChange}
          placeholder="e.g. 'Eagle Eye Scalper'"
          helperText="Give your strategy a catchy name"
          sx={{ mb: 2 }}
        />

        <TextField
          margin="dense"
          name="description"
          label="Strategy Description"
          fullWidth
          multiline
          rows={3}
          variant="outlined"
          value={formData.description}
          onChange={handleChange}
          placeholder="Describe your trading style, risk management, etc."
          sx={{ mb: 2 }}
        />

        <div style={{ display: 'flex', gap: '16px' }}>
          <TextField
            margin="dense"
            name="performanceFee"
            label="Performance Fee"
            type="number"
            fullWidth
            variant="outlined"
            value={formData.performanceFee}
            onChange={handleChange}
            InputProps={{
              endAdornment: <InputAdornment position="end">%</InputAdornment>,
            }}
            helperText="Your profit share from copiers"
          />

          <TextField
            margin="dense"
            name="minDeposit"
            label="Min. Deposit"
            type="number"
            fullWidth
            variant="outlined"
            value={formData.minDeposit}
            onChange={handleChange}
            InputProps={{
              startAdornment: <InputAdornment position="start">$</InputAdornment>,
            }}
            helperText="Minimum balance required to copy"
          />
        </div>

        <Typography variant="subtitle2" sx={{ mt: 3, mb: 1, fontWeight: 'bold' }}>
          Visibility
        </Typography>
        
        <FormControlLabel
          control={
            <Switch
              name="isPublic"
              checked={formData.isPublic}
              onChange={handleChange}
              color="success"
            />
          }
          label={formData.isPublic ? "Public (Visible to everyone)" : "Private (Hidden)"}
        />

      </DialogContent>
      <DialogActions sx={{ p: 3 }}>
        <Button onClick={onClose} color="inherit">Cancel</Button>
        <Button onClick={handleSubmit} variant="contained" color="primary">
          Save & Publish
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default MasterProfileModal;