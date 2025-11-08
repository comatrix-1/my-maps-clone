import React, { useState, ChangeEvent } from 'react';
import useMapStore from './store';

interface ILayer {
  id: string;
  name: string;
  visible: boolean;
  items: string[];
  type?: 'marker' | 'polyline' | 'polygon' | 'circle';
}

const SidePanel: React.FC = () => {
  const { 
    layers, 
    addLayer, 
    toggleLayerVisibility, 
    importKML,
    importKMZ,
    exportKML,
    removeLayer,
    renameLayer,
    setActiveLayer,
    activeLayerId
  } = useMapStore();
  
  const [newLayerName, setNewLayerName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedLayer, setSelectedLayer] = useState<string | null>(null);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [editLayerName, setEditLayerName] = useState('');

  const handleAddLayer = () => {
    if (newLayerName.trim()) {
      addLayer({
        name: newLayerName,
        visible: true,
        items: []
      });
      setNewLayerName('');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
    }
  };

const handleImport = async () => {
  if (selectedFile && selectedLayer) {
    try {
      if (selectedFile.name.endsWith('.kml')) {
        const content = await selectedFile.text();
        importKML(selectedLayer, content);
      } else if (selectedFile.name.endsWith('.kmz')) {
        // For KMZ, we need to use a file reader
        const arrayBuffer = await selectedFile.arrayBuffer();
        importKMZ(selectedLayer, arrayBuffer);
      }
      setSelectedFile(null);
    } catch (error) {
      console.error('Error importing file:', error);
    }
  }
};

const handleExport = (layerId: string) => {
  const kmlContent = exportKML(layerId);
  if (!kmlContent) return;
  
  // Create a download link
  const blob = new Blob([kmlContent], { type: 'application/vnd.google-earth.kml+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `map-export-${new Date().toISOString().split('T')[0]}.kml`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

  const startEditingLayer = (layer: ILayer) => {
    setEditingLayerId(layer.id);
    setEditLayerName(layer.name);
  };

  const saveLayerEdit = (id: string) => {
    if (editLayerName.trim()) {
      renameLayer(id, editLayerName);
      setEditingLayerId(null);
    }
  };

  const handleLayerDelete = (id: string) => {
    if (globalThis.confirm('Are you sure you want to delete this layer?')) {
      removeLayer(id);
      if (selectedLayer === id) {
        setSelectedLayer(null);
      }
    }
  };

  return (
    <div className="side-panel">
      <div className="panel-header">
        <h3>Layers</h3>
        <div className="add-layer">
          <input
            type="text"
            value={newLayerName}
            onChange={(e) => setNewLayerName(e.target.value)}
            placeholder="New layer name"
          />
          <button onClick={handleAddLayer}>+</button>
        </div>
      </div>

      <div className="layers-list">
        {layers.map((layer) => (
          <div key={layer.id} className="layer-item">
            <div className="layer-header">
              <input
                type="checkbox"
                checked={layer.visible}
                onChange={() => toggleLayerVisibility(layer.id)}
                aria-label={`Toggle ${layer.name} visibility`}
              />
              {editingLayerId === layer.id ? (
                <input
                  type="text"
                  value={editLayerName}
                  onChange={(e) => setEditLayerName(e.target.value)}
                  onBlur={() => saveLayerEdit(layer.id)}
                  onKeyDown={(e) => e.key === 'Enter' && saveLayerEdit(layer.id)}
                  autoFocus
                />
              ) : (
                <button 
                  type="button"
                  className={`layer-name ${activeLayerId === layer.id ? 'active' : ''}`}
                  onClick={() => setActiveLayer(layer.id)}
                  onKeyDown={(e) => e.key === 'Enter' && setActiveLayer(layer.id)}
                >
                  {layer.name}
                </button>
              )}
              <div className="layer-actions">
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedLayer(selectedLayer === layer.id ? null : layer.id);
                  }}
                  aria-label="Layer options"
                >
                  ⋮
                </button>
              </div>
            </div>
            
            {selectedLayer === layer.id && (
              <div className="layer-options">
                <div className="import-section">
                  <input 
                    type="file" 
                    accept=".kml,.kmz" 
                    onChange={handleFileChange}
                    id={`file-upload-${layer.id}`}
                  />
                  <button 
                    onClick={handleImport} 
                    disabled={!selectedFile}
                    className="import-btn"
                  >
                    Import KML/KMZ
                  </button>
                </div>
                <div className="layer-actions-menu">
                  <button onClick={() => startEditingLayer(layer)}>Rename</button>
                  <button onClick={() => handleLayerDelete(layer.id)}>Delete</button>
                  <button disabled>Export</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <style>{`
        .side-panel {
          position: absolute;
          top: 60px;
          left: 20px;
          width: 300px;
          background: white;
          border-radius: 8px;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
          z-index: 1000;
          max-height: calc(100vh - 80px);
          overflow-y: auto;
        }
        .panel-header {
          padding: 15px;
          border-bottom: 1px solid #eee;
        }
        .panel-header h3 {
          margin: 0 0 10px 0;
        }
        .add-layer {
          display: flex;
          margin-top: 10px;
        }
        .add-layer input {
          flex: 1;
          padding: 8px;
          margin-right: 5px;
          border: 1px solid #ddd;
          border-radius: 4px;
        }
        .add-layer button {
          padding: 0 12px;
          background: #4CAF50;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
        }
        .layers-list {
          padding: 10px;
        }
        .layer-item {
          margin-bottom: 10px;
          border: 1px solid #eee;
          border-radius: 4px;
          overflow: hidden;
        }
        .layer-header {
          display: flex;
          align-items: center;
          padding: 8px 12px;
          background: #f8f9fa;
          cursor: pointer;
        }
        .layer-header input[type="checkbox"] {
          margin-right: 8px;
        }
        .layer-name {
          flex: 1;
          padding: 4px 0;
          background: none;
          border: none;
          text-align: left;
          cursor: pointer;
          font-size: inherit;
          color: inherit;
        }
        .layer-name.active {
          font-weight: bold;
          color: #1a73e8;
        }
        .layer-actions {
          margin-left: auto;
        }
        .layer-actions button {
          background: none;
          border: none;
          cursor: pointer;
          padding: 4px 8px;
          font-size: 16px;
          color: #666;
        }
        .layer-options {
          padding: 12px;
          background: #fff;
          border-top: 1px solid #eee;
        }
        .import-section {
          margin-bottom: 12px;
        }
        .import-section input[type="file"] {
          width: 100%;
          margin-bottom: 8px;
          font-size: 12px;
        }
        .import-btn {
          width: 100%;
          padding: 8px;
          background: #4CAF50;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 14px;
        }
        .import-btn:disabled {
          background: #cccccc;
          cursor: not-allowed;
        }
        .layer-actions-menu {
          display: flex;
          gap: 8px;
          margin-top: 10px;
        }
        .layer-actions-menu button {
          flex: 1;
          padding: 6px;
          font-size: 12px;
          background: #f0f0f0;
          border: 1px solid #ddd;
          border-radius: 4px;
          cursor: pointer;
        }
        .layer-actions-menu button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .layer-actions-menu button:hover:not(:disabled) {
          background: #e0e0e0;
        }
      `}</style>
    </div>
  );
};

export default SidePanel;
