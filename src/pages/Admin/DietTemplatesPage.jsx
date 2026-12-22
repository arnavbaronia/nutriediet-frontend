import React, { useState, useEffect } from "react";
import { Button } from "react-bootstrap";
import { FaTrashAlt, FaPlusCircle, FaSave, FaEdit, FaSort, FaBars, FaArrowUp, FaArrowDown } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import api from '../../api/axiosInstance';
import "../../styles/DietTemplatesPage.css";

const DietTemplatesPage = () => {
  const [dietTemplates, setDietTemplates] = useState([]);
  const [selectedDietTemplate, setSelectedDietTemplate] = useState(null);
  const [dietDetails, setDietDetails] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [error, setError] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [isReordering, setIsReordering] = useState(false);
  const [reorderList, setReorderList] = useState([]);
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [reorderError, setReorderError] = useState(null);

  const navigate = useNavigate();
  useEffect(() => {
    const fetchDietTemplates = async () => {
      try {
        const response = await api.get("/admin/diet_templates");
        // server already returns templates in the saved display order
        setDietTemplates(response.data.list || []);
        setError(null);
      } catch (err) {
        setError("Failed to fetch diet templates. Please try again.");
      }
    };
    fetchDietTemplates();
  }, []);

  const fetchDietTemplateById = async (dietTemplateId) => {
    if (!dietTemplateId) return;
    try {
      const response = await api.get(`/admin/diet_templates/${dietTemplateId}`);
      if (response.data && response.data.template) {
        setDietDetails(response.data.template);
      }
    } catch (err) {
      setDietDetails("Error loading diet details.");
    }
  };

  const handleTemplateSelect = (template) => {
    setSelectedDietTemplate(template);
    fetchDietTemplateById(template.ID);
  };

  const confirmDelete = (templateId) => {
    setTemplateToDelete(templateId);
    setShowDeleteModal(true);
  };

  const cancelDelete = () => {
    setShowDeleteModal(false);
    setTemplateToDelete(null);
  };

  const executeDelete = async () => {
    if (!templateToDelete) return;

    setShowDeleteModal(false);
    setDeleting(true);

    try {
      await api.post(`/admin/diet_templates/${templateToDelete}/delete`);
      setDietTemplates(dietTemplates.filter((t) => t.ID !== templateToDelete));
      if (selectedDietTemplate?.ID === templateToDelete) {
        setSelectedDietTemplate(null);
        setDietDetails("");
      }
      setSuccessMessage("Diet template deleted successfully!");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      setError("Failed to delete diet template. Please try again.");
    } finally {
      setDeleting(false);
      setTemplateToDelete(null);
    }
  };

  const handleSaveAs = () => {
    if (!selectedDietTemplate) return;
    navigate("/admin/diet_templates/save_as", {
      state: {
        originalName: selectedDietTemplate.Name,
        dietDetails: dietDetails,
      },
    });
  };

  const startReorder = () => {
    setReorderList([...dietTemplates]);
    setReorderError(null);
    setIsReordering(true);
  };

  const cancelReorder = () => {
    setIsReordering(false);
    setReorderList([]);
    setReorderError(null);
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const moveTemplate = (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= reorderList.length || fromIndex === toIndex) return;
    const updated = [...reorderList];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);
    setReorderList(updated);
  };

  const handleDragStart = (index) => (e) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = "move";
    // Firefox requires some data to be set for drag to start
    e.dataTransfer.setData("text/plain", String(index));
  };

  const handleDragOver = (index) => (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverIndex !== index) setDragOverIndex(index);
  };

  const handleDrop = (index) => (e) => {
    e.preventDefault();
    if (dragIndex !== null) moveTemplate(dragIndex, index);
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const saveOrder = async () => {
    setSavingOrder(true);
    setReorderError(null);
    try {
      await api.post("/admin/diet_templates/reorder", {
        template_ids: reorderList.map((t) => t.ID),
      });
      setDietTemplates(reorderList);
      setIsReordering(false);
      setReorderList([]);
      setSuccessMessage("Diet template order saved successfully!");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      setReorderError(
        err.response?.data?.error || "Failed to save order. Please try again."
      );
    } finally {
      setSavingOrder(false);
    }
  };

  const menuTemplates = isReordering ? reorderList : dietTemplates;

  return (
    <div className="diet-templates-page">
      <h1 className="page-title">Diet Templates</h1>
      {successMessage && (
      <div className="success-message-container">
        <div className="success-message12">
          <span>{successMessage}</span>
        </div>
      </div>
    )}
      <div className="template-container">
        <div className="template-menu">
          <div className="menu-header">
            <h3>Diet Templates</h3>
          </div>
          <div className="scrollable-menu">
            {menuTemplates.map((template, index) =>
              isReordering ? (
                <div
                  key={template.ID}
                  className={`menu-item reorder-item ${dragIndex === index ? "dragging" : ""} ${
                    dragOverIndex === index && dragIndex !== index ? "drag-over" : ""
                  }`}
                  draggable
                  onDragStart={handleDragStart(index)}
                  onDragOver={handleDragOver(index)}
                  onDrop={handleDrop(index)}
                  onDragEnd={handleDragEnd}
                >
                  <FaBars className="drag-handle" />
                  <span className="reorder-name">{template.Name}</span>
                  <div className="reorder-arrows">
                    <button
                      type="button"
                      onClick={() => moveTemplate(index, index - 1)}
                      disabled={index === 0 || savingOrder}
                      aria-label={`Move ${template.Name} up`}
                    >
                      <FaArrowUp />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveTemplate(index, index + 1)}
                      disabled={index === reorderList.length - 1 || savingOrder}
                      aria-label={`Move ${template.Name} down`}
                    >
                      <FaArrowDown />
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  key={template.ID}
                  className={`menu-item ${selectedDietTemplate?.ID === template.ID ? "active" : ""}`}
                  onClick={() => handleTemplateSelect(template)}
                >
                  {template.Name}
                </div>
              )
            )}
          </div>
        </div>

        <div className="template-content">
          <div className="action-buttons">
            {isReordering ? (
              <>
                <Button
                  onClick={saveOrder}
                  disabled={savingOrder}
                  className="btn-save-order"
                >
                  <FaSave /> {savingOrder ? "Saving..." : "Save Order"}
                </Button>
                <Button
                  onClick={cancelReorder}
                  disabled={savingOrder}
                  className="btn-cancel-order"
                >
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <Button onClick={() => navigate("/admin/diet_templates/new")} className="btn-create">
                  <FaPlusCircle /> Create New
                </Button>
                <Button
                  onClick={handleSaveAs}
                  disabled={!selectedDietTemplate}
                  className="btn-save"
                >
                  <FaSave /> Save As
                </Button>
                <Button
                  onClick={() => navigate(`/admin/diet_templates/${selectedDietTemplate?.ID}`)}
                  disabled={!selectedDietTemplate}
                  className="btn-edit"
                >
                  <FaEdit /> Edit
                </Button>
                <Button
                  onClick={() => confirmDelete(selectedDietTemplate?.ID)}
                  disabled={!selectedDietTemplate}
                  className="btn-delete"
                >
                  <FaTrashAlt /> Delete
                </Button>
                <Button
                  onClick={startReorder}
                  disabled={dietTemplates.length < 2}
                  className="btn-reorder"
                >
                  <FaSort /> Reorder
                </Button>
              </>
            )}
          </div>

          {reorderError && <p className="reorder-error">{reorderError}</p>}

          <div className="template-details">
            {isReordering ? (
              <p className="info-text">
                Drag templates or use the arrows to change their order, then click Save Order.
              </p>
            ) : selectedDietTemplate ? (
              <div className="single-container">
                <h2>{selectedDietTemplate.Name}</h2>
                <div className="diet-details-box">
                  {dietDetails.split('\n').map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              </div>
            ) : (
              <p className="info-text">Select a template from the menu to view details.</p>
            )}
          </div>
          {showDeleteModal && (
          <div className="modal-overlay">
            <div className="delete-modal">
              <h3>Confirm Deletion</h3>
              <p>Are you sure you want to delete the diet template: "{dietTemplates.find(t => t.ID === templateToDelete)?.Name}"?</p>
              <div className="modal-buttons">
                <button
                  className="modal-button modal-cancel"
                  onClick={cancelDelete}
                  disabled={deleting}
                >
                  Cancel
                </button>
                <button
                  className="modal-button modal-confirm"
                  onClick={executeDelete}
                  disabled={deleting}
                >
                  {deleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};

export default DietTemplatesPage;
