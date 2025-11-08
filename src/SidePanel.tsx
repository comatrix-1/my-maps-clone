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
    <div className="absolute top-[60px] left-5 w-[300px] bg-white rounded-lg shadow-lg z-[1000] max-h-[calc(100vh-80px)] overflow-y-auto">
      <div className="p-4 border-b border-gray-200">
        <h3 className="text-lg font-medium mb-2.5">Layers</h3>
        <div className="flex mt-2.5">
          <input
            type="text"
            value={newLayerName}
            onChange={(e) => setNewLayerName(e.target.value)}
            placeholder="New layer name"
            className="flex-1 px-2 py-2 mr-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button 
            onClick={handleAddLayer}
            className="px-3 py-0 bg-green-500 text-white rounded-md hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            +
          </button>
        </div>
      </div>

      <div className="p-2.5">
        {layers.map((layer) => {
          const layerItems = getLayerItems(layer.id);
          return (
            <div key={layer.id} className="mb-2.5 border border-gray-200 rounded-md overflow-hidden">
              <div className="flex items-center px-3 py-2 bg-gray-50 cursor-pointer">
                <div
                  className="flex items-center flex-1"
                  onClick={() => toggleLayerExpand(layer.id)}
                >
                  <span className="mr-2 text-sm">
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
                    className="mr-2"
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
                      className="flex-1 mr-2 px-1 py-0.5 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  ) : (
                    <span
                      className={`flex-1 py-1 cursor-pointer ${activeLayerId === layer.id ? 'font-bold text-blue-600' : ''}`}
                      onClick={() => setActiveLayer(layer.id)}
                    >
                      {layer.name} <span className="text-gray-500 text-sm">({layer.items.length})</span>
                    </span>
                  )}
                </div>
                <div className="ml-auto">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedLayer(selectedLayer === layer.id ? null : layer.id);
                    }}
                    aria-label="Layer options"
                    className="px-2 py-1 text-gray-600 hover:bg-gray-200 rounded"
                  >
                    ⋮
                  </button>
                </div>
              </div>

              {expandedLayers[layer.id] && (
                <div className="px-3 py-2 pl-9 border-t border-gray-100">
                  {layerItems.map((item) => (
                    <div
                      key={item.id}
                      className={`flex items-center py-1 text-sm border-b border-gray-50 ${selectedObjectId === item.id ? 'bg-blue-50' : ''} hover:bg-gray-50 cursor-pointer`}
                      onClick={() => handleItemClick(item)}
                    >
                      <span className="mr-2">{getItemIcon(item)}</span>
                      <span className="whitespace-nowrap overflow-hidden text-ellipsis">
                        {item.label || `Unnamed ${'center' in item ? 'circle' : 'points' in item ? (item.points.length > 2 ? 'polygon' : 'polyline') : 'marker'}`}
                      </span>
                    </div>
                  ))}
                  {layer.items.length === 0 && (
                    <div className="text-gray-400 text-xs italic py-2 text-center">
                      No items in this layer
                    </div>
                  )}
                </div>
              )}
              {selectedLayer === layer.id && (
                <div className="px-3 py-2 bg-gray-50 border-t border-gray-200">
                  <div className="mb-3">
                    <input
                      type="file"
                      accept=".kml,.kmz"
                      onChange={handleFileChange}
                      id={`file-upload-${layer.id}`}
                      className="w-full mb-2 text-xs"
                    />
                    <button
                      onClick={handleImport}
                      disabled={!selectedFile}
                      className={`w-full py-1.5 text-white rounded-md text-sm ${selectedFile ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-400 cursor-not-allowed'}`}
                    >
                      Import KML/KMZ
                    </button>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditingLayer(layer);
                      }}
                      className="flex-1 px-2 py-1 text-xs bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200"
                    >
                      Rename
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLayerDelete(layer.id);
                      }}
                      className="flex-1 px-2 py-1 text-xs bg-red-100 border border-red-200 text-red-700 rounded-md hover:bg-red-200"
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
                      className="flex-[1_0_100%] px-2 py-1 text-xs bg-gray-200 border border-gray-300 rounded-md hover:bg-gray-300 mt-1"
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
    </div>
  );
};

export default SidePanel;