import { useState, useMemo, ChangeEvent } from 'react';
import useMapStore from './store';
import type { ICircle, IPolyline, IPolygon } from './types';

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
    activeLayerId,
    circles,
    polylines,
    polygons,
    selectedObjectId,
    setSelectedObject
  } = useMapStore();

  const [expandedLayers, setExpandedLayers] = useState<Record<string, boolean>>({});

  // Handle item click - focus on the map element
  const handleItemClick = (item: ICircle | IPolyline | IPolygon) => {
    console.log('handleItemClick() item: ', item)
    setSelectedObject(item.id);
    // The map component should handle focusing on the selected element
  };

  // Get all items for a specific layer
  const getLayerItems = useMemo(() => (layerId: string) => {
    const layer = layers.find(l => l.id === layerId);
    if (!layer) return [];

    return [
      ...circles.filter(c => layer.items.includes(c.id)),
      ...polylines.filter(p => layer.items.includes(p.id)),
      ...polygons.filter(p => layer.items.includes(p.id))
    ] as (ICircle | IPolyline | IPolygon)[];
  }, [layers, circles, polylines, polygons]);

  // Get icon for item type
  const getItemIcon = (item: any) => {
    if ('center' in item) return '⭕';
    if ('points' in item) {
      return item.points.length > 2 ? '⬡' : '➖';
    }
    return '📍';
  };

  // Toggle layer expansion
  const toggleLayerExpand = (layerId: string) => {
    setExpandedLayers(prev => ({
      ...prev,
      [layerId]: !prev[layerId]
    }));
  };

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
        {layers.map((layer) => {
          const layerItems = getLayerItems(layer.id);
          return (
            <div key={layer.id} className="layer-item">
              <div className="layer-header">
                <div
                  className="layer-header-content"
                  onClick={() => toggleLayerExpand(layer.id)}
                  style={{ display: 'flex', alignItems: 'center', flex: 1 }}
                >
                  <span className="expand-icon" style={{ marginRight: '8px' }}>
                    {expandedLayers[layer.id] ? '▼' : '▶'}
                  </span>
                  <input
                    type="checkbox"
                    checked={layer.visible}
                    onChange={(e) => {
                      e.stopPropagation();
                      toggleLayerVisibility(layer.id);
                    }}
                    aria-label={`Toggle ${layer.name} visibility`}
                    onClick={(e) => e.stopPropagation()}
                    style={{ marginRight: '8px' }}
                  />
                  {editingLayerId === layer.id ? (
                    <input
                      type="text"
                      value={editLayerName}
                      onChange={(e) => setEditLayerName(e.target.value)}
                      onBlur={() => saveLayerEdit(layer.id)}
                      onKeyDown={(e) => e.key === 'Enter' && saveLayerEdit(layer.id)}
                      onClick={(e) => e.stopPropagation()}
                      autoFocus
                      style={{ flex: 1, marginRight: '8px' }}
                    />
                  ) : (
                    <span
                      className={`layer-name ${activeLayerId === layer.id ? 'active' : ''}`}
                      style={{ flex: 1, cursor: 'pointer' }}
                      onClick={() => setActiveLayer(layer.id)}
                    >
                      {layer.name} <span style={{ color: '#666', fontSize: '0.9em' }}>({layer.items.length})</span>
                    </span>
                  )}
                </div>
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

              {expandedLayers[layer.id] && (
                <div className="layer-items" style={{ padding: '8px 12px 8px 36px', borderTop: '1px solid #f0f0f0' }}>
                  {layerItems.map((item) => (
                    <div
                      key={item.id}
                      className="layer-item-row"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: '4px 0',
                        fontSize: '13px',
                        borderBottom: '1px solid #f8f8f8'
                      }}
                      data-selected={selectedObjectId === item.id}
                    >
                      <span style={{ marginRight: '8px' }}>{getItemIcon(item)}</span>
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.label || `Unnamed ${'center' in item ? 'circle' : 'points' in item ? (item.points.length > 2 ? 'polygon' : 'polyline') : 'marker'}`}
                      </span>
                      <button
                        onClick={() => handleItemClick(item)}
                        style={{
                          flex: 1,
                          padding: '4px 8px',
                          fontSize: '12px',
                          background: '#f0f0f0',
                          border: '1px solid #ddd',
                          borderRadius: '4px',
                          cursor: 'pointer'
                        }}
                      >
                        Select
                      </button>
                    </div>
                  ))}
                  {layer.items.length === 0 && (
                    <div style={{ color: '#999', fontSize: '12px', fontStyle: 'italic', padding: '8px 0', textAlign: 'center' }}>
                      No items in this layer
                    </div>
                  )}
                </div>
              )}
              {selectedLayer === layer.id && (
                <div className="layer-options" style={{ padding: '8px 12px', background: '#f9f9f9', borderTop: '1px solid #eee' }}>
                  <div className="import-section" style={{ marginBottom: '12px' }}>
                    <input
                      type="file"
                      accept=".kml,.kmz"
                      onChange={handleFileChange}
                      id={`file-upload-${layer.id}`}
                      style={{ width: '100%', marginBottom: '8px', fontSize: '12px' }}
                    />
                    <button
                      onClick={handleImport}
                      disabled={!selectedFile}
                      style={{
                        width: '100%',
                        padding: '6px',
                        background: '#4CAF50',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '13px'
                      }}
                    >
                      Import KML/KMZ
                    </button>
                  </div>
                  <div className="layer-actions-menu" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditingLayer(layer);
                      }}
                      style={{
                        flex: 1,
                        padding: '4px 8px',
                        fontSize: '12px',
                        background: '#f0f0f0',
                        border: '1px solid #ddd',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                    >
                      Rename
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLayerDelete(layer.id);
                      }}
                      style={{
                        flex: 1,
                        padding: '4px 8px',
                        fontSize: '12px',
                        background: '#f8d7da',
                        border: '1px solid #f5c6cb',
                        borderRadius: '4px',
                        color: '#721c24',
                        cursor: 'pointer'
                      }}
                    >
                      Delete
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const kmlContent = exportKML(layer.id);
                        if (!kmlContent) return;

                        const blob = new Blob([kmlContent], { type: 'application/vnd.google-earth.kml+xml' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `${layer.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.kml`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                      }}
                      style={{
                        flex: '1 0 100%',
                        padding: '4px 8px',
                        fontSize: '12px',
                        background: '#e2e3e5',
                        border: '1px solid #d6d8db',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        marginTop: '4px'
                      }}
                    >
                      Export as KML
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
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
