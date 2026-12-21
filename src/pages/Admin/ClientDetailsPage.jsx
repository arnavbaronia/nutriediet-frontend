import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axiosInstance';
import { useParams } from 'react-router-dom';
import 'chart.js/auto';
import { Line } from 'react-chartjs-2';
import CreateDietPage from "./CreateDietPage";
import '../../styles/ClientDetailsPage.css';
import logger from '../../utils/logger';
import {
  formatLocalDate,
  parseInputDate,
  withCalculatedNextPaymentDate,
} from '../../utils/constants';

const ClientDetailsPage = () => {
  const { client_id } = useParams();
  const [client, setClient] = useState({
    name: '',
    first_name: '',
    last_name: '',
    age: '',
    email: '',
    city: '',
    phone_number: '',
    height: '',
    starting_weight: '',
    dietary_preference: '',
    medical_history: '',
    allergies: '',
    locality: '',
    diet_recall: '',
    exercise: '',
    package: '',
    amount_paid: '',
    total_amount: '',
    amount_due: '',
    remarks: '',
    comments: '',
    next_payment_date: '',
    last_payment_date: '',
    created_at: '',
    date_of_joining: '',
    dietitian_id: '',
    group_id: '',
    stay: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [isActive, setIsActive] = useState(true);
  const [diets, setDiets] = useState([]);
  const [weightHistory, setWeightHistory] = useState([]);
  const [updatedWeight, setUpdatedWeight] = useState("");
  const [feedback, setFeedback] = useState("");
  const [weightUpdateSuccess, setWeightUpdateSuccess] = useState(null);
  const [originalValues, setOriginalValues] = useState({});
  const [selectedWeekNumber, setSelectedWeekNumber] = useState("");
  const [availableWeeks, setAvailableWeeks] = useState([]);
  const [weightUpdateTrigger, setWeightUpdateTrigger] = useState(0);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // const [dietHistory, setDietHistory] = useState([]);

  const navigate = useNavigate();

  const formatDateForInput = (date) => formatLocalDate(date);

  const formatDateForPayload = (date) => {
    if (!date) return null;
    const parsed =
      typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? parseInputDate(date)
        : new Date(date);
    if (!parsed || Number.isNaN(parsed.getTime())) return null;
    return new Date(
      Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate())
    ).toISOString();
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
  
    api
      .get(`/admin/client/${client_id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((response) => {
        const clientData = response.data.client;
  
        const name =
          clientData.name?.trim() ||
          `${clientData.first_name?.trim() || ""} ${
            clientData.last_name?.trim() || ""
          }`.trim() ||
          "N/A";
  
        const formattedClient = withCalculatedNextPaymentDate({
          ...clientData,
          name,
          amount_paid: clientData.amount_paid?.toString() || "",
          next_payment_date: formatDateForInput(clientData.next_payment_date),
          last_payment_date: formatDateForInput(clientData.last_payment_date),
          date_of_joining: formatDateForInput(clientData.date_of_joining),
          created_at: formatDateForInput(clientData.created_at),
        });
  
        setClient(formattedClient);
        
        setOriginalValues({
          ...clientData,
          name: clientData.name || name,
          amount_paid: clientData.amount_paid,
        });
  
        setDiets(response.data.diets);
        setIsActive(clientData.is_active);
  
        return api.get(`/admin/client/${client_id}/diet_history`
        );
      })
      .then((response) => {
        const dietHistory = response.data.diet_history_regular || [];

              const sortedWeeks = dietHistory
        .map(entry => entry.week_number)
        .sort((a, b) => b - a);
      
        const recentWeeks = [...new Set(sortedWeeks)].slice(0, 2); 
        setAvailableWeeks(recentWeeks);
        
        if (recentWeeks.length > 0) {
          setSelectedWeekNumber(recentWeeks[0]);
        }
        
        const weightDataFromDiet = dietHistory
          .filter(entry => entry && entry.weight) 
          .map(entry => ({
            date: new Date(entry.date),
            weight: parseFloat(entry.weight)
          }))
          .sort((a, b) => a.date - b.date);
        
        setWeightHistory(weightDataFromDiet);
        setLoading(false);
      })
      .catch((error) => {
        logger.error("Error fetching client details", error);
        setError("Error fetching client details. Please try again later.");
        setLoading(false);
      });
  }, [client_id]);

  const refreshAvailableWeeks = async () => {
    const token = localStorage.getItem("token");
    try {
      const response = await api.get(`/admin/client/${client_id}/diet_history`
      );
      
      const dietHistory = response.data.diet_history_regular || [];
      const sortedWeeks = dietHistory
        .map(entry => entry.week_number)
        .sort((a, b) => b - a);
      
      const recentWeeks = [...new Set(sortedWeeks)].slice(0, 2); 
      setAvailableWeeks(recentWeeks);
      
      if (recentWeeks.length > 0 && !selectedWeekNumber) {
        setSelectedWeekNumber(recentWeeks[0]);
      }
    } catch (error) {
      logger.error("Error refreshing available weeks", error);
    }
  };

  const handleWeightUpdate = async () => {
    const token = localStorage.getItem("token");

    if (!updatedWeight) {
      setError("Please enter a valid weight.");
      return;
    }

    if (!selectedWeekNumber) {
      setError("Please select a week number.");
      return;
    }

    try {
      const response = await api.post(
        `/admin/${client_id}/weight_update`,
        {
          weight: parseFloat(updatedWeight),
          week_number: parseInt(selectedWeekNumber),
          feedback: feedback,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.status === 200) {
        setWeightUpdateSuccess("Weight and feedback updated successfully!");
        setUpdatedWeight("");
        setFeedback("");
        setSelectedWeekNumber(availableWeeks.length > 0 ? availableWeeks[0] : "");

        setTimeout(() => setWeightUpdateSuccess(null), 3000);

        setWeightUpdateTrigger(prev => prev + 1);

        const dietHistoryResponse = await api.get(`/admin/client/${client_id}/diet_history`
        );
        
        const dietHistory = dietHistoryResponse.data.diet_history_regular || [];
        
        const weightDataFromDiet = dietHistory
          .filter(entry => entry.weight) 
          .map(entry => ({
            date: new Date(entry.date),
            weight: parseFloat(entry.weight)
          }))
          .sort((a, b) => a.date - b.date);
        
        setWeightHistory(weightDataFromDiet);
      }
    } catch (error) {
      logger.error("Error updating weight and feedback", error);
      setError("Failed to update weight and feedback. Please try again.");
    }
  };

  const weightData = {
    labels: [
      'Starting Weight', 
      ...weightHistory.map((entry) =>
        entry.date.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
        })
      )
    ],
    datasets: [
      {
        label: "Weight (kg)",
        data: [
          parseFloat(client.starting_weight || 0),
          ...weightHistory.map((entry) => entry.weight)
        ],
        borderColor: "rgba(75, 192, 192, 1)",
        backgroundColor: "rgba(75, 192, 192, 0.2)",
        borderWidth: 2,
        pointRadius: 5,
        pointBackgroundColor: [
          "blue",
          ...weightHistory.map((entry, index) => {
            if (index > 0) {
              return entry.weight > weightHistory[index - 1].weight ? "red" : "green";
            }
            return entry.weight > parseFloat(client.starting_weight || 0) ? "red" : "green";
          })
        ],
        tension: 0.4,
      },
    ],
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
  
    setClient((prevClient) => {
      let updatedClient = { ...prevClient, [name]: value };
  
      if (name === "package" || name === "last_payment_date" || name === "date_of_joining") {
        updatedClient = withCalculatedNextPaymentDate(updatedClient);
      }
  
      if (name === "total_amount" || name === "amount_paid") {
        const total = parseFloat(updatedClient.total_amount) || 0;
        const paid = parseFloat(updatedClient.amount_paid) || 0;
        updatedClient.amount_due = total - paid;
      }
  
      return updatedClient;
    });
  };

  const handleActivateDeactivate = async () => {
    const token = localStorage.getItem('token');
    try {

      const response = await api.post(
        `/admin/client/${client_id}/activation`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data.success) {
        setIsActive((prevState) => !prevState);
        setError(null);
      } else {
        setError(response.data.message || 'Failed to activate/deactivate the client.');
      }
    } catch (error) {
      logger.error('Error activating/deactivating client', error);
      setError('Error activating/deactivating client. Please try again later.');
    }
  };

  const handleDeleteClient = async () => {
    const token = localStorage.getItem('token');
    setDeleting(true);
    try {
      const response = await api.post(
        `/admin/client/${client_id}/delete`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data.success) {
        setShowDeleteModal(false);
        navigate('/admin/clients');
      } else {
        setError(response.data.error || 'Failed to delete the client.');
        setShowDeleteModal(false);
      }
    } catch (error) {
      logger.error('Error deleting client', error);
      setError(
        error.response?.data?.error ||
          'Error deleting client. Please try again later.'
      );
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  // const handleCreateDietClick = (client) => {
  //   localStorage.setItem("selectedClient", JSON.stringify(client));
  //   navigate(`/admin/${client.id}/creatediet`);
  // };

  // const handleDietAction = (action, dietId) => {
  //   Handle diet actions
  // };

  const handleSubmit = (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
  
    const payload = {};
    const fieldsToCheck = [
      'name', 'age', 'email', 'city', 'phone_number', 'height', 
      'starting_weight', 'dietary_preference', 'medical_history', 
      'allergies', 'locality', 'diet_recall', 'exercise', 'package', 
      'amount_paid', 'total_amount', 'amount_due', 'remarks', 'comments',
      'next_payment_date', 'last_payment_date', 'date_of_joining', 'dietitian_id', 'group_id', 'stay'
    ];
  
    fieldsToCheck.forEach(field => {
      const currentValue = client[field];
      const originalValue = originalValues[field];
  
      if (field === 'next_payment_date' || currentValue !== originalValue) {
        if (field.includes('_date') || field === 'date_of_joining') {
          payload[field] = formatDateForPayload(currentValue);
        } 
        else if (['age', 'height', 'starting_weight', 'amount_paid', 'total_amount', 'amount_due', 'dietitian_id', 'group_id'].includes(field)) {
          payload[field] = currentValue ? parseInt(currentValue, 10) : null;
        }
        else {
          payload[field] = currentValue;
        }
      }
    });
  
    if (payload.name) {
      const [first_name, ...last_nameArr] = payload.name.split(' ');
      payload.first_name = first_name || '';
      payload.last_name = last_nameArr.join(' ') || '';
    }
  
    if (Object.keys(payload).length === 0) {
      setSuccessMessage('No changes detected.');
      setTimeout(() => setSuccessMessage(null), 3000);
      return;
    }
  
    api
      .post(`/admin/client/${client_id}`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((response) => {
        const updatedClient = response.data.client;
  
        const updatedValues = {
          ...updatedClient,
          name: updatedClient.name || client.name,
          next_payment_date: updatedClient.next_payment_date || client.next_payment_date,
          last_payment_date: updatedClient.last_payment_date,
          date_of_joining: updatedClient.date_of_joining,
          created_at: updatedClient.created_at,
        };
  
        setClient(prev =>
          withCalculatedNextPaymentDate({
            ...prev,
            ...updatedValues,
            next_payment_date: formatDateForInput(updatedValues.next_payment_date),
            last_payment_date: formatDateForInput(updatedValues.last_payment_date),
            date_of_joining: formatDateForInput(updatedValues.date_of_joining),
            created_at: formatDateForInput(updatedValues.created_at),
          })
        );
  
        setOriginalValues(prev => ({
          ...prev,
          ...updatedValues
        }));
  
        setError(null);
        setSuccessMessage('Details updated successfully!');
        setTimeout(() => setSuccessMessage(null), 3000);
      })
      .catch((error) => {
        logger.error('Error updating client info', error);
        setError('Error updating client info.');
      });
  };

  if (loading) {
    return <p>Loading...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  return (
    <div className="client-container">
      {successMessage && (
        <div className="success-message-container">
          <div className="success-message4">{successMessage}</div>
        </div>
      )}
      <h2 className="client-heading">{client.name}'s Details</h2>
      <div className="form-row" style={{ 
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 350px)',
        gap: '145px',
        justifyContent: 'center',
        alignItems: 'left',
        marginBottom: '15px'
      }}>
        <div className="form-group" style={{ display: 'flex', flexDirection: 'column' }}>
          <label htmlFor="client_id">Client ID</label>
          <input
            type="text"
            id="client_id"
            name="client_id"
            value={client_id}
            className="client-input"
            readOnly
            style={{ width: '100%', textAlign: 'left' }}
          />
        </div>
        <div className="form-group" style={{ display: 'flex', flexDirection: 'column' }}>
          <label htmlFor="name" style={{ textAlign: 'left' }}>Name</label>
          <input
            type="text"
            id="name"
            name="name"
            value={client.name}
            className="client-input"
            readOnly
            style={{ width: '100%', textAlign: 'left' }}
          />
        </div>
        <div className="form-group" style={{ display: 'flex', flexDirection: 'column' }}>
          <label htmlFor="phone_number" style={{ textAlign: 'left' }}>Phone Number</label>
          <input
            type="text"
            id="phone_number"
            name="phone_number"
            value={client.phone_number}
            className="client-input"
            readOnly
            style={{ width: '100%', textAlign: 'left' }}
          />
        </div>
      </div>
      <CreateDietPage 
        weightUpdateTrigger={weightUpdateTrigger} 
        onDietSent={refreshAvailableWeeks}
      />      
      
      <h2>Weight History</h2>
      {weightHistory.length > 0 ? (
        <div className="weight-history-graph">
          <Line data={weightData} />
        </div>
      ) : (
        <p className="no-history">No weight history available!</p>
      )}

      <div className="form-group weight-update-container">
        <label htmlFor="updated_weight">Update Weight (kg)</label>
        <input
          type="number"
          id="updated_weight"
          name="updated_weight"
          value={updatedWeight}
          className="client-input"
          style={{ marginTop: '-10px' }}
          onChange={(e) => setUpdatedWeight(e.target.value)}
          placeholder="Enter weight"
        />

        {/* Week Number Dropdown */}
        <label htmlFor="week_number" style={{ marginTop: '10px' }}>Select Week Number</label>
        <select
          id="week_number"
          name="week_number"
          value={selectedWeekNumber}
          className="client-input select-input"
          style={{ marginTop: '-10px', width: '20%' }}
          onChange={(e) => setSelectedWeekNumber(e.target.value)}
        >
          <option value="">Select Week</option>
          {availableWeeks.map(week => (
            <option key={week} value={week}>Week {week}</option>
          ))}
        </select>

        {/* Add feedback input field */}
        <label htmlFor="feedback" style={{ marginTop: '10px' }}>Feedback</label>
        <textarea
          id="feedback"
          name="feedback"
          value={feedback}
          className="feedback-input"
          style={{ marginTop: '-10px', width: '100%', height: '80px' }}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="Enter feedback"
        />

        <button type="button" className="update-weight-btn" onClick={handleWeightUpdate}>
          Update Weight and Feedback
        </button>

        {weightUpdateSuccess && <div className="success-message4">{weightUpdateSuccess}</div>}
      </div>

        <div className="form-background">
          <form onSubmit={handleSubmit} className="client-form">

          {/* Name, Age, Phone Number, Email */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="client_id">Client ID</label>
              <input
                type="text"
                id="client_id"
                name="client_id"
                value={client_id}
                className="client-input"
                readOnly
              />
            </div>
            <div className="form-group">
              <label htmlFor="name">Name</label>
              <input
                type="text"
                id="name"
                name="name"
                value={client.name}
                className="client-input"
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="age">Age</label>
              <input
                type="number"
                id="age"
                name="age"
                value={client.age}
                className="client-input"
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="phone_number">Phone Number</label>
              <input
                type="text"
                id="phone_number"
                name="phone_number"
                value={client.phone_number}
                className="client-input"
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                value={client.email}
                className="client-input"
                readOnly
              />
            </div>
          </div>

          {/* City, Locality, Height, Starting Weight, Dietary Preference */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="city">City</label>
              <input
                type="text"
                id="city"
                name="city"
                value={client.city}
                className="client-input"
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="locality">Locality</label>
              <input
                type="text"
                id="locality"
                name="locality"
                value={client.locality}
                className="client-input"
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="height">Height (cm)</label>
              <input
                type="number"
                id="height"
                name="height"
                value={client.height}
                className="client-input"
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="starting_weight">Starting Weight (kg)</label>
              <input
                type="number"
                id="starting_weight"
                name="starting_weight"
                value={client.starting_weight}
                className="client-input"
                onChange={handleChange}
              />
            </div>
              <div className="form-group">
                <label htmlFor="dietary_preference">Dietary Preference</label>
                <select
                  id="dietary_preference"
                  name="dietary_preference"
                  value={client.dietary_preference}
                  className="client-input select-input"
                  onChange={handleChange}
                  style={{ width: '100%', marginRight: '-10px' }}
                >
                  <option value="">Select</option>
                  <option value="Veg">Veg</option>
                  <option value="Non-Veg">Non-Veg</option>
                  <option value="Eggetarian">Eggetarian</option>
                </select>
              </div>
          </div>

          {/* Medical History, Allergies, Exercise, Dietitian ID, Group ID */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="stay">Stay</label>
              <select
                id="stay"
                name="stay"
                value={client.stay || ""}
                onChange={handleChange}
                className="client-input select-input"
              >
                <option value="">Select Stay</option>
                <option value="Home">Home</option>
                <option value="PG">PG</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="dietitian_id">Dietitian</label>
              <select
                id="dietitian_id"
                name="dietitian_id"
                value={client.dietitian_id}
                className="client-input select-input"
                onChange={handleChange}
              >
                <option value="">Select Dietitian</option>
                {[...Array(4)].map((_, i) => (
                  <option key={i+1} value={i+1}>Dietitian {i+1}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="group_id">Group</label>
              <select
                id="group_id"
                name="group_id"
                value={client.group_id}
                className="client-input select-input"
                onChange={handleChange}
              >
                <option value="">Select Group</option>
                {[...Array(6)].map((_, i) => (
                  <option key={i+1} value={i+1}>Group {i+1}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="date_of_joining">Date of Joining</label>
              <input
                type="date"
                id="date_of_joining"
                name="date_of_joining"
                value={client.date_of_joining}
                className="client-input"
                onChange={handleChange}
              />
            </div>
          </div>

          {/* Package, Total Amount, Amount Paid, Amount Due, Next Payment Date, Last Payment Date, Date of Joining */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="package">Package</label>
              <select
                id="package"
                name="package"
                value={client.package}
                className="client-input select-input"
                onChange={handleChange}
                style={{ width: '100%' }}
              >
                <option value="">Select</option>
                <option value="4 Weeks">4 Weeks</option>
                <option value="8 Weeks">8 Weeks</option>
                <option value="12 Weeks">12 Weeks</option>
                <option value="24 Weeks">24 Weeks</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="total_amount">Total Amount (₹)</label>
              <input
                type="number"
                id="total_amount"
                name="total_amount"
                value={client.total_amount}
                className="client-input"
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="amount_paid">Amount Paid (₹)</label>
              <input
                type="number"
                id="amount_paid"
                name="amount_paid"
                value={client.amount_paid}
                className="client-input"
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="amount_due">Amount Due (₹)</label>
              <input
                type="number"
                id="amount_due"
                name="amount_due"
                value={client.amount_due || (client.total_amount - client.amount_paid)}
                className="client-input"
                readOnly
              />
            </div>
            <div className="form-group">
              <label htmlFor="last_payment_date">Last Payment Date</label>
              <input
                type="date"
                id="last_payment_date"
                name="last_payment_date"
                value={client.last_payment_date}
                className="client-input"
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="next_payment_date">Next Payment Date</label>
              <input
                type="date"
                id="next_payment_date"
                name="next_payment_date"
                value={client.next_payment_date}
                className="client-input"
                readOnly
              />
            </div>
          </div>
          <div className="form-group">
              <label htmlFor="medical_history">Medical History</label>
              <input
                type="text"
                id="medical_history"
                name="medical_history"
                value={client.medical_history}
                className="client-textarea client-textarea-large"
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="allergies">Allergies</label>
              <input
                type="text"
                id="allergies"
                name="allergies"
                value={client.allergies}
                className="client-textarea client-textarea-large"
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="exercise">Exercise</label>
              <input
                type="text"
                id="exercise"
                name="exercise"
                value={client.exercise}
                className="client-textarea client-textarea-large"
                onChange={handleChange}
              />
            </div>
          {/* Comments, Diet Recall and Remarks */}
          <div className="form-group">
            <label htmlFor="comments">Comments</label>
            <textarea
              id="comments"
              name="comments"
              value={client.comments}
              onChange={handleChange}
              className="client-textarea client-textarea-large"
            />
          </div>
          <div className="form-group">
            <label htmlFor="diet_recall">Diet Recall</label>
            <textarea
              id="diet_recall"
              name="diet_recall"
              value={client.diet_recall}
              onChange={handleChange}
              className="client-textarea client-textarea-large"
            />
          </div>
          <div className="form-group">
            <label htmlFor="remarks">Remarks</label>
            <textarea
              id="remarks"
              name="remarks"
              value={client.remarks}
              onChange={handleChange}
              className="client-textarea client-textarea-large"
            />
          </div>
          <button type="submit" className="update-button">Update</button>

          <button type="button" onClick={handleActivateDeactivate} className="toggle-button">
            {isActive ? 'Deactivate' : 'Activate'} Account
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="delete-account-button"
          >
            Delete Account
          </button>
        </form>
      </div>

      {showDeleteModal && (
        <div className="modal-overlay">
          <div className="delete-modal">
            <h3>Delete Client Account</h3>
            <p>
              Are you sure you want to delete <strong>{client.name || client.email}</strong>?
              They will be removed from both active and inactive client lists. If they sign up
              again later, they will start with a new account and no previous diet history.
            </p>
            <div className="modal-buttons">
              <button
                type="button"
                className="modal-button modal-cancel"
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="modal-button modal-confirm"
                onClick={handleDeleteClient}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientDetailsPage;