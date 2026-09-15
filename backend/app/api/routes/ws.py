import logging
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.core.websocket import websocket_manager

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Real-Time WebSockets"])

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """
    Control room real-time WebSocket connection endpoint.
    Broadcasts incident.created, incident.status_changed, and telemetry streams.
    """
    await websocket_manager.connect(websocket)
    try:
        # Send initial connection handshake confirmation
        await websocket.send_json({
            "event": "connection.established",
            "message": "Connected to ResQ AI real-time telemetry stream",
        })
        while True:
            # Keep connection open and handle any client ping/pongs
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        websocket_manager.disconnect(websocket)
    except Exception as e:
        logger.warning(f"WebSocket connection error: {e}")
        websocket_manager.disconnect(websocket)
