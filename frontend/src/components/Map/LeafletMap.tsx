import { useEffect, useMemo, useRef, useState, memo, useCallback } from 'react';
import toast from 'react-hot-toast';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';
// @ts-ignore - leaflet-routing-machine doesn't have proper ES module exports
import 'leaflet-routing-machine';
import { MAP_CONFIG } from '../../config/mapConfig';
import { Location, Event } from '../../types';

// Fix for default markers in Leaflet with Webpack/Vite (avoid explicit any)
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface LeafletMapProps {
  locations: Location[];
  events?: Event[];
  selectedLocation?: Location;
  onLocationSelect?: (location: Location) => void;
  onEventSelect?: (event: Event) => void;
  className?: string;
  enableRouting?: boolean;
  routingMode?: boolean;
  onToggleRouting?: () => void;
}

export const LeafletMap = memo<LeafletMapProps>(({
  locations = [],
  events: _events = [],
  selectedLocation,
  onLocationSelect,
  onEventSelect: _onEventSelect,
  className = '',
  enableRouting = false,
  routingMode = false,
  onToggleRouting: _onToggleRouting,
}) => {
  // TODO: Implement events display and onEventSelect functionality
  
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const routingControlRef = useRef<any>(null); // Routing control reference
  
  // Existing state
  const [mapStyle, setMapStyle] = useState<'default' | 'satellite' | 'dark' | 'terrain'>('default');
  const [showEvents, setShowEvents] = useState(true);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  
  // New routing state
  const [waypoints, setWaypoints] = useState<L.LatLng[]>([]);
  const [routeInfo, setRouteInfo] = useState<{distance: string; time: string; instructions: string[]} | null>(null);
  const waypointMarkersRef = useRef<L.Marker[]>([]);

  // Memoized callback for location selection
  const handleLocationSelect = useCallback((location: Location) => {
    onLocationSelect?.(location);
  }, [onLocationSelect]);

  // Memoized callback for event toggle
  const handleEventToggle = useCallback(() => {
    setShowEvents(prev => !prev);
  }, []);

  // Function to create immediate waypoint markers
  const createWaypointMarker = useCallback((latlng: L.LatLng, isStart: boolean) => {
    if (!mapInstanceRef.current) {
      return null;
    }

    const markerIcon = isStart ? '🚩' : '🎯';
    const bgColor = isStart ? '#22c55e' : '#ef4444';
    const label = isStart ? 'START' : 'END';
    
    const marker = L.marker(latlng, {
      icon: L.divIcon({
        html: `
          <div style="
            background: ${bgColor}; 
            color: white;
            border-radius: 50%; 
            width: 40px; 
            height: 40px; 
            display: flex; 
            align-items: center; 
            justify-content: center; 
            font-weight: bold;
            font-size: 20px;
            border: 3px solid white;
            box-shadow: 0 4px 12px rgba(0,0,0,0.4);
            animation: bounce 0.6s ease-out;
            position: relative;
            z-index: 2000;
          ">${markerIcon}</div>
          <div style="
            position: absolute;
            top: 45px;
            left: 50%;
            transform: translateX(-50%);
            background: ${bgColor};
            color: white;
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 10px;
            font-weight: bold;
            white-space: nowrap;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            z-index: 2001;
          ">${label}</div>
        `,
        iconSize: [40, 60],
        iconAnchor: [20, 20],
        className: 'routing-waypoint-marker'
      }),
      zIndexOffset: 2000 // Ensure our markers are above everything else
    }).addTo(mapInstanceRef.current);

    return marker;
  }, []);

  // New routing callbacks (currently unused, keeping for future routing features)

  const handleMapClick = useCallback((e: L.LeafletMouseEvent) => {
    if (!routingMode || !enableRouting) return;
    
    const clickPoint = e.latlng;
    
    setWaypoints(prev => {
      // If we already have 2 waypoints, don't allow more (this prevents the third click issue)
      if (prev.length >= 2) {
        toast('🚫 Route is set! Click "Clear Route" to start a new navigation.', { 
          duration: 3000,
          style: { background: '#f59e0b', color: 'white' }
        });
        return prev; // Don't change waypoints
      }
      
      const newWaypoints = [...prev, clickPoint];
      
      // Clear existing waypoint markers
      waypointMarkersRef.current.forEach(marker => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.removeLayer(marker);
        }
      });
      
      // Create new markers for all waypoints
      const newMarkers: L.Marker[] = [];
      newWaypoints.forEach((waypoint, index) => {
        const marker = createWaypointMarker(waypoint, index === 0);
        if (marker) {
          newMarkers.push(marker);
          console.log(`Created waypoint marker ${index === 0 ? 'START' : 'END'} at`, waypoint);
        }
      });
      waypointMarkersRef.current = newMarkers;
      console.log('Total waypoint markers created:', newMarkers.length);
      
      // Provide user feedback
      if (prev.length === 0) {
        toast.success('🚩 Start point set! Click another location for your destination.', { 
          duration: 2000,
          style: { background: '#22c55e', color: 'white' }
        });
      } else if (prev.length === 1) {
        toast.success('🎯 Destination set! Calculating route...', { 
          duration: 2000,
          style: { background: '#ef4444', color: 'white' }
        });
      }
      
      return newWaypoints;
    });
  }, [routingMode, enableRouting, createWaypointMarker]);

  const handleClearRoute = useCallback(() => {
    setWaypoints([]);
    setRouteInfo(null);
    
    // Clear waypoint markers
    waypointMarkersRef.current.forEach(marker => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.removeLayer(marker);
      }
    });
    waypointMarkersRef.current = [];
    
    // Clear routing control
    if (routingControlRef.current && mapInstanceRef.current) {
      mapInstanceRef.current.removeControl(routingControlRef.current);
      routingControlRef.current = null;
    }
    
    toast.success('🗑️ Route cleared! Click on the map to start a new route.', { 
      duration: 2000,
      style: { background: '#6b7280', color: 'white' }
    });
  }, []);

  // Initialize map
  useEffect(() => {
    if (mapRef.current && !mapInstanceRef.current) {
      try {
        // Create map instance
        const map = L.map(mapRef.current, {
          zoomControl: false // We'll add custom controls
        }).setView(
          [MAP_CONFIG.center.lat, MAP_CONFIG.center.lng],
          MAP_CONFIG.zoom
        );

        // Add zoom control in bottom right
        L.control.zoom({
          position: 'bottomright'
        }).addTo(map);

        // Add tile layer
        const tileLayer = L.tileLayer(MAP_CONFIG.tileLayer.url, {
          attribution: MAP_CONFIG.tileLayer.attribution,
          maxZoom: MAP_CONFIG.maxZoom,
          minZoom: MAP_CONFIG.minZoom
        });
        
        tileLayer.addTo(map);

        // Set campus bounds (optional - allows zooming beyond campus)
        // Uncomment the following lines if you want to restrict map bounds
        // const bounds = L.latLngBounds(
        //   [CAMPUS_BOUNDS.south, CAMPUS_BOUNDS.west],
        //   [CAMPUS_BOUNDS.north, CAMPUS_BOUNDS.east]
        // );
        // map.setMaxBounds(bounds);

        mapInstanceRef.current = map;
        
        // Add click handler for routing
        map.on('click', handleMapClick);
        
        setIsMapLoaded(true);
        setMapError(null);
      } catch (error) {
        console.error('Error initializing map:', error);
        setMapError('Failed to load map. Please refresh the page.');
        toast.error('Failed to load map. Please refresh.');
      }
    }

    return () => {
      // Clean up waypoint markers
      waypointMarkersRef.current.forEach(marker => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.removeLayer(marker);
        }
      });
      
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        setIsMapLoaded(false);
      }
    };
  }, [handleMapClick]);

  // Handle routing when waypoints change
  useEffect(() => {
    if (!mapInstanceRef.current || !enableRouting || waypoints.length < 2) {
      return;
    }

    // Remove existing routing control
    if (routingControlRef.current) {
      mapInstanceRef.current.removeControl(routingControlRef.current);
      routingControlRef.current = null;
    }

    try {
      console.log('Creating routing control with waypoints:', waypoints);
      
      // Create routing control with OSRM
      const routingControl = (L as any).Routing.control({
        waypoints: waypoints,
        routeWhileDragging: false,
        addWaypoints: false,
        draggableWaypoints: false,
        createMarker: function() {
          // Return null to prevent routing control from creating its own markers
          // We handle markers ourselves with immediate feedback
          return null;
        },
        router: (L as any).Routing.osrmv1({
          serviceUrl: 'https://router.project-osrm.org/route/v1',
          profile: 'foot', // Walking routes for campus navigation
        }),
        lineOptions: {
          styles: [
            { color: '#3b82f6', opacity: 0.9, weight: 8 },
            { color: '#ffffff', opacity: 1.0, weight: 6 }
          ]
        },
        show: true, // Show the routing instructions panel
        summaryTemplate: '<h2 class="routing-summary">🗺️ Route Summary: {distance}, {time}</h2>',
        fitSelectedRoutes: false, // Don't auto-fit the map to route
        collapsible: true, // Allow collapsing the directions
        position: 'topright' // Position the directions panel
      });

      // Add event listeners
      routingControl.on('routesfound', function(e: any) {
        console.log('Route found event:', e);
        const routes = e.routes;
        if (routes && routes.length > 0) {
          const route = routes[0];
          const distance = (route.summary.totalDistance / 1000).toFixed(2) + ' km';
          const time = Math.round(route.summary.totalTime / 60) + ' min';
          const instructions = route.instructions?.map((instruction: any) => instruction.text) || [];
          
          setRouteInfo({ distance, time, instructions });
          toast.success(`🗺️ Route found: ${distance}, ${time}`, { 
            duration: 4000,
            style: { background: '#16a34a', color: 'white' }
          });
        }
      });

      routingControl.on('routingerror', function(e: any) {
        console.error('Routing error:', e);
        toast.error('Could not find route between selected points');
        setRouteInfo(null);
      });

      // Add to map
      console.log('Adding routing control to map...');
      routingControl.addTo(mapInstanceRef.current);
      routingControlRef.current = routingControl;
      console.log('Routing control added successfully');

      // Re-add our waypoint markers to ensure they're on top
      setTimeout(() => {
        waypointMarkersRef.current.forEach(marker => {
          if (mapInstanceRef.current && marker.getElement()) {
            // Force markers to be visible by re-adding them
            marker.addTo(mapInstanceRef.current);
          }
        });
        console.log('Waypoint markers re-added to ensure visibility');
      }, 100);

    } catch (error) {
      console.error('Error creating route:', error);
      toast.error('Error creating route. Please try again.');
    }
  }, [waypoints, enableRouting]);

  // Clear waypoint markers when routing mode is disabled
  useEffect(() => {
    if (!routingMode && waypointMarkersRef.current.length > 0) {
      waypointMarkersRef.current.forEach(marker => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.removeLayer(marker);
        }
      });
      waypointMarkersRef.current = [];
      setWaypoints([]);
      setRouteInfo(null);
    }
  }, [routingMode]);

  // Use the already filtered locations from props, with fallback sample data
  const filteredLocations = useMemo(() => {
    if (Array.isArray(locations) && locations.length > 0) return locations;
    return [
      {
        _id: 'sample-1',
        name: 'Main Academic Block',
        description: 'Primary academic building with classrooms and faculty offices',
        type: 'building' as const,
        coordinates: { lat: 30.3548, lng: 76.3635 },
        tags: ['academic', 'main'],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        _id: 'sample-2', 
        name: 'Central Library',
        description: 'Main library with study areas and digital resources',
        type: 'building' as const,
        coordinates: { lat: 30.3558, lng: 76.3645 },
        tags: ['library', 'study'],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        _id: 'sample-3',
        name: 'Student Cafeteria',
        description: 'Main dining facility for students and staff',
        type: 'poi' as const,
        coordinates: { lat: 30.3538, lng: 76.3625 },
        tags: ['food', 'dining'],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];
  }, [locations]);

  // Update markers when locations or events change
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    // Clear existing markers
    markersRef.current.forEach(marker => {
      mapInstanceRef.current?.removeLayer(marker);
    });
    markersRef.current = [];

    // Pins/markers have been removed as requested
    // Location and event markers are disabled for now
  }, [filteredLocations, _events, handleLocationSelect, showEvents]);

  // Handle selected location
  useEffect(() => {
    if (selectedLocation && selectedLocation.coordinates && mapInstanceRef.current) {
      mapInstanceRef.current.setView(
        [selectedLocation.coordinates.lat, selectedLocation.coordinates.lng],
        18
      );
    }
  }, [selectedLocation]);

  // Change map style
  const changeMapStyle = (style: 'default' | 'satellite' | 'dark' | 'terrain') => {
    if (!mapInstanceRef.current) return;

    // Remove current tile layer
    mapInstanceRef.current.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        mapInstanceRef.current?.removeLayer(layer);
      }
    });

    // Add new tile layer
    let tileConfig = MAP_CONFIG.tileLayer;
    if (style !== 'default') {
      tileConfig = MAP_CONFIG.alternativeTiles[style];
    }

    const tileLayer = L.tileLayer(tileConfig.url, {
      attribution: tileConfig.attribution,
      maxZoom: MAP_CONFIG.maxZoom,
      minZoom: MAP_CONFIG.minZoom
    });

    tileLayer.addTo(mapInstanceRef.current);
    setMapStyle(style);
  };

  return (
    <div className={`relative ${className}`}>
      {/* Map Controls (style switcher) with Accessibility */}
      <div className="map-controls" role="toolbar" aria-label="Map style controls">
        <button
          className={`layer-toggle-btn ${mapStyle === 'default' ? 'ring-2 ring-green-500' : ''}`}
          title="Default map view"
          aria-label="Switch to default map view"
          aria-pressed={mapStyle === 'default'}
          onClick={() => changeMapStyle('default')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              changeMapStyle('default');
            }
          }}
        >
          M
        </button>
        <button
          className={`layer-toggle-btn ${mapStyle === 'satellite' ? 'ring-2 ring-green-500' : ''}`}
          title="Satellite map view"
          aria-label="Switch to satellite map view"
          aria-pressed={mapStyle === 'satellite'}
          onClick={() => changeMapStyle('satellite')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              changeMapStyle('satellite');
            }
          }}
        >
          S
        </button>
        <button
          className={`layer-toggle-btn ${mapStyle === 'dark' ? 'ring-2 ring-green-500' : ''}`}
          title="Dark map view"
          aria-label="Switch to dark map view"
          aria-pressed={mapStyle === 'dark'}
          onClick={() => changeMapStyle('dark')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              changeMapStyle('dark');
            }
          }}
        >
          D
        </button>
        <button
          className={`layer-toggle-btn ${mapStyle === 'terrain' ? 'ring-2 ring-green-500' : ''}`}
          title="Terrain map view"
          aria-label="Switch to terrain map view"
          aria-pressed={mapStyle === 'terrain'}
          onClick={() => changeMapStyle('terrain')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              changeMapStyle('terrain');
            }
          }}
        >
          T
        </button>
        <button
          className={`layer-toggle-btn ${showEvents ? 'ring-2 ring-emerald-500' : ''}`}
          title="Toggle events display"
          aria-label={`${showEvents ? 'Hide' : 'Show'} events on map`}
          aria-pressed={showEvents}
          onClick={() => handleEventToggle()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleEventToggle();
            }
          }}
        >
          🎫
        </button>
        
        {/* Navigation Controls - Only show if routing is enabled */}
        {/* This is now handled by the sidebar */}
      </div>

      {/* Enhanced Navigation Bar */}
      {enableRouting && routingMode && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg shadow-lg px-6 py-3 flex items-center gap-4 backdrop-blur-sm border border-white/20">
          <div className="flex items-center gap-2">
            {waypoints.length === 0 && (
              <>
                <span className="text-lg">🚩</span>
                <p className="text-sm font-medium">Click anywhere on the map to set your <strong>START POINT</strong></p>
              </>
            )}
            {waypoints.length === 1 && (
              <>
                <span className="text-lg">🎯</span>
                <p className="text-sm font-medium">Great! Now click to set your <strong>DESTINATION</strong></p>
              </>
            )}
            {waypoints.length === 2 && routeInfo && (
              <>
                <span className="text-lg">✅</span>
                <p className="text-sm font-medium">Route Complete: <strong>{routeInfo.distance}</strong> • <strong>{routeInfo.time}</strong> • Click "Clear" to start new route</p>
              </>
            )}
            {waypoints.length === 2 && !routeInfo && (
              <>
                <span className="text-lg animate-spin">⏳</span>
                <p className="text-sm font-medium">Calculating optimal route...</p>
              </>
            )}
          </div>
          {waypoints.length > 0 && (
            <button
              className="text-white/80 hover:text-white hover:bg-white/20 rounded-full p-1 transition-colors"
              title="Clear route"
              aria-label="Clear current route"
              onClick={handleClearRoute}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          )}
        </div>
      )}

      {/* Search Results Counter with Accessibility */}
    <div 
      className={`absolute top-4 z-[1000] bg-white rounded-lg shadow-lg px-3 py-2 ${
        enableRouting ? 'right-4' : 'left-4'
      }`}
      role="status"
      aria-live="polite"
      aria-label={`Search results: ${(Array.isArray(filteredLocations) ? filteredLocations.length : 0)} location${(Array.isArray(filteredLocations) ? filteredLocations.length : 0) !== 1 ? 's' : ''} found`}
    >
        <span className="text-sm font-medium">
      {(Array.isArray(filteredLocations) ? filteredLocations.length : 0)} location{(Array.isArray(filteredLocations) ? filteredLocations.length : 0) !== 1 ? 's' : ''} found
        </span>
      </div>

      {/* Loading State with Accessibility */}
      {!isMapLoaded && !mapError && (
        <div 
          className="absolute inset-0 bg-gray-50 flex items-center justify-center z-[2000]"
          role="status"
          aria-live="polite"
          aria-label="Loading campus map"
        >
          <div className="text-center">
            <div 
              className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"
              aria-hidden="true"
            />
            <p className="text-gray-600 text-sm">Loading campus map...</p>
          </div>
        </div>
      )}

      {/* Error State with Accessibility */}
      {mapError && (
        <div 
          className="absolute inset-0 bg-red-50 flex items-center justify-center z-[2000]"
          role="alert"
          aria-live="assertive"
          aria-label={`Map error: ${mapError}`}
        >
          <div className="text-center">
            <div className="text-red-600 text-xl mb-2" aria-hidden="true">⚠️</div>
            <p className="text-red-600 text-sm">{mapError}</p>
          </div>
        </div>
      )}

      {/* Map Container with Accessibility */}
      <div 
        ref={mapRef} 
        className={`w-full h-full rounded-lg overflow-hidden ${routingMode ? 'routing-active' : ''}`}
        role="img"
        aria-label={
          routingMode 
            ? (waypoints.length >= 2 
              ? 'Interactive campus map showing completed route - clear route to start new navigation'
              : 'Interactive campus map in navigation mode - click to set waypoints')
            : 'Interactive campus map showing locations and events'
        }
        tabIndex={0}
        onKeyDown={(e) => {
          // Allow map to receive focus for keyboard navigation
          if (e.key === 'Enter') {
            e.preventDefault();
            mapRef.current?.focus();
          }
        }}
        style={{ 
          minHeight: '500px',
          height: '100%',
          background: '#f8fafc',
          cursor: routingMode && enableRouting 
            ? (waypoints.length >= 2 ? 'not-allowed' : 'crosshair')
            : 'grab'
        }}
      />
    </div>
  );
});

LeafletMap.displayName = 'LeafletMap';

export default LeafletMap;
