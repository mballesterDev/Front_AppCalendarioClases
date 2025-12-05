import React, { useState, useEffect, useRef } from 'react';
import Pusher from 'pusher-js';
import { eventEmitter } from '../utils/eventEmitter';

const ChatComponent = ({ currentUser }) => {
    const [activeRoom, setActiveRoom] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [chatRooms, setChatRooms] = useState([]);
    const [students, setStudents] = useState([]);
    const [allStudents, setAllStudents] = useState([]);
    const [teachers, setTeachers] = useState([]);
    const [selectedFile, setSelectedFile] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState({
        rooms: false,
        students: false,
        allStudents: false,
        teachers: false,
        messages: false,
        sending: false,
        deleting: false
    });
    const [error, setError] = useState(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
    const [showAllStudents, setShowAllStudents] = useState(false);
    const fileInputRef = useRef(null);
    const messagesEndRef = useRef(null);
    const messagesContainerRef = useRef(null);

    // Estado para controlar visibilidad en móvil
    const [isMobile, setIsMobile] = useState(false);

    // Detectar tamaño de pantalla
    useEffect(() => {
        const checkMobile = () => {
            const mobile = window.innerWidth < 768;
            setIsMobile(mobile);
        };

        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Scroll to bottom of messages
    const scrollToBottom = () => {
        const container = messagesContainerRef.current;
        if (container) {
            container.scrollTop = container.scrollHeight;
        }
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Configure Pusher
    useEffect(() => {
        if (!currentUser) return;

        const pusher = new Pusher('c0fc8ce24c06ebef7a64', {
            cluster: 'eu',
            forceTLS: true
        });

        return () => {
            pusher.disconnect();
        };
    }, [currentUser]);

    // Load conversations and users
    useEffect(() => {
        if (currentUser) {
            fetchChatRooms();
            if (currentUser.role === 'teacher') {
                fetchStudents();
                fetchAllStudents();
            } else {
                fetchTeachers();
            }
        }
    }, [currentUser]);

    // Subscribe to active room
    useEffect(() => {
        if (activeRoom && currentUser) {
            const pusher = new Pusher('c0fc8ce24c06ebef7a64', {
                cluster: 'eu',
                forceTLS: true
            });

            const channelName = `chat-room-${activeRoom.id}`;
            const channel = pusher.subscribe(channelName);
            
            channel.bind('new-message', (data) => {
                setMessages(prev => [...prev, data.message]);
                updateLastMessageInChats(data.message);
                scrollToBottom();
                
                if (data.message.sender.id !== currentUser.id) {
                    console.log('ChatComponent: Disparando evento message-received (desde Pusher)');
                    eventEmitter.emit('message-received');
                }
            });

            channel.bind('message-deleted', (data) => {
                setMessages(prev => prev.filter(msg => msg.id !== data.message_id));
            });

            return () => {
                pusher.unsubscribe(channelName);
            };
        }
    }, [activeRoom, currentUser]);

    // Actualizar último mensaje en la lista de chats
    const updateLastMessageInChats = (newMessage) => {
        setChatRooms(prev => prev.map(room => {
            if (room.id === newMessage.room) {
                return {
                    ...room,
                    last_message: newMessage,
                    unread_count: room.id === activeRoom?.id ? 0 : (room.unread_count + 1)
                };
            }
            return room;
        }));

        if (currentUser.role === 'teacher') {
            setStudents(prev => prev.map(student => {
                if (student.chat_room_id === newMessage.room) {
                    return {
                        ...student,
                        last_message: newMessage,
                        unread_messages: student.chat_room_id === activeRoom?.id ? 0 : (student.unread_messages + 1)
                    };
                }
                return student;
            }));
            
            setAllStudents(prev => prev.map(student => {
                if (student.chat_room_id === newMessage.room) {
                    return {
                        ...student,
                        last_message: newMessage,
                        unread_messages: student.chat_room_id === activeRoom?.id ? 0 : (student.unread_messages + 1)
                    };
                }
                return student;
            }));
        }
    };

    // Función para resetear contadores de mensajes no leídos
    const resetUnreadCounters = (roomId) => {
        setChatRooms(prev => prev.map(room => 
            room.id === roomId ? { ...room, unread_count: 0 } : room
        ));
        
        if (currentUser.role === 'teacher') {
            setStudents(prev => prev.map(student => 
                student.chat_room_id === roomId ? { ...student, unread_messages: 0 } : student
            ));
            
            setAllStudents(prev => prev.map(student => 
                student.chat_room_id === roomId ? { ...student, unread_messages: 0 } : student
            ));
        }
    };

    const fetchChatRooms = async () => {
        try {
            setLoading(prev => ({ ...prev, rooms: true }));
            setError(null);
            
            const token = localStorage.getItem('token');
            if (!token) {
                throw new Error('No authentication token found');
            }

            const response = await fetch('https://manelteacher.pythonanywhere.com/api/chat/rooms/my_chats/', {
                headers: {
                    'Authorization': `Token ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.detail || `Error ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            setChatRooms(data);
            
            console.log('ChatComponent: Disparando evento chat-rooms-updated (desde fetchChatRooms)');
            eventEmitter.emit('chat-rooms-updated');
        } catch (error) {
            console.error('Error fetching chat rooms:', error);
            setError('Error loading conversations: ' + error.message);
        } finally {
            setLoading(prev => ({ ...prev, rooms: false }));
        }
    };

    const fetchStudents = async () => {
        try {
            setLoading(prev => ({ ...prev, students: true }));
            setError(null);
            const token = localStorage.getItem('token');
            
            const response = await fetch('https://manelteacher.pythonanywhere.com/api/chat/teacher-students/', {
                headers: {
                    'Authorization': `Token ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.detail || `Error ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            setStudents(data);
        } catch (error) {
            console.error('Error fetching students:', error);
            setError('Error loading students: ' + error.message);
        } finally {
            setLoading(prev => ({ ...prev, students: false }));
        }
    };

    // Función NUEVA para obtener TODOS los estudiantes
    const fetchAllStudents = async () => {
        try {
            setLoading(prev => ({ ...prev, allStudents: true }));
            setError(null);
            const token = localStorage.getItem('token');
            
            const response = await fetch('https://manelteacher.pythonanywhere.com/api/chat/students/all/', {
                headers: {
                    'Authorization': `Token ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.detail || `Error ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            setAllStudents(data);
        } catch (error) {
            console.error('Error fetching all students:', error);
            setError('Error loading all students: ' + error.message);
        } finally {
            setLoading(prev => ({ ...prev, allStudents: false }));
        }
    };

    const fetchTeachers = async () => {
        try {
            setLoading(prev => ({ ...prev, teachers: true }));
            setError(null);
            const token = localStorage.getItem('token');
            
            const response = await fetch('https://manelteacher.pythonanywhere.com/api/chat/teachers/all/', {
                headers: {
                    'Authorization': `Token ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.detail || `Error ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            setTeachers(data);
        } catch (error) {
            console.error('Error fetching teachers:', error);
            setError('Error loading teachers: ' + error.message);
        } finally {
            setLoading(prev => ({ ...prev, teachers: false }));
        }
    };

    const fetchRoomMessages = async (roomId) => {
        try {
            setLoading(prev => ({ ...prev, messages: true }));
            setError(null);
            const token = localStorage.getItem('token');
            
            const response = await fetch(`https://manelteacher.pythonanywhere.com/api/chat/messages/room_messages/?room_id=${roomId}`, {
                headers: {
                    'Authorization': `Token ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.detail || `Error ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            setMessages(data);
            
            await markMessagesAsRead(roomId);
            
            setTimeout(scrollToBottom, 30);
            
        } catch (error) {
            console.error('Error fetching messages:', error);
            setError('Error loading messages: ' + error.message);
        } finally {
            setLoading(prev => ({ ...prev, messages: false }));
        }
    };

    // Marcar mensajes como leídos
    const markMessagesAsRead = async (roomId) => {
        try {
            const token = localStorage.getItem('token');
            
            resetUnreadCounters(roomId);
            
            console.log('ChatComponent: Disparando evento messages-read (desde markMessagesAsRead)');
            eventEmitter.emit('messages-read');
            
            await fetch(`https://manelteacher.pythonanywhere.com/api/chat/messages/mark_room_read/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Token ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ room_id: roomId })
            });
            
        } catch (error) {
            console.error('Error marking messages as read:', error);
        }
    };

    const selectRoom = (room) => {
        setActiveRoom(room);
        setMessages([]);
        
        resetUnreadCounters(room.id);
        
        console.log('ChatComponent: Disparando evento messages-read (desde selectRoom)');
        eventEmitter.emit('messages-read');
        
        setTimeout(scrollToBottom, 10);
        
        fetchRoomMessages(room.id);
    };

    const selectStudent = async (student) => {
        if (currentUser.role === 'teacher') {
            const existingRoom = chatRooms.find(room => room.student.id === student.id);
            if (existingRoom) {
                selectRoom(existingRoom);
            } else {
                // Si no hay conversación previa, mostrar mensaje informativo
                setError(`No previous conversation with ${student.username}. The student must start the conversation first.`);
            }
        }
    };

    const selectTeacher = async (teacher) => {
        if (currentUser.role === 'student') {
            const existingRoom = chatRooms.find(room => room.teacher.id === teacher.id);
            if (existingRoom) {
                selectRoom(existingRoom);
            } else {
                try {
                    const token = localStorage.getItem('token');
                    const response = await fetch('https://manelteacher.pythonanywhere.com/api/chat/rooms/start_chat/', {
                        method: 'POST',
                        headers: {
                            'Authorization': `Token ${token}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ teacher_id: teacher.id })
                    });

                    if (response.ok) {
                        const newRoom = await response.json();
                        setChatRooms(prev => [...prev, newRoom]);
                        selectRoom(newRoom);
                        
                        console.log('ChatComponent: Disparando evento chat-rooms-updated (desde selectTeacher)');
                        eventEmitter.emit('chat-rooms-updated');
                    } else {
                        const errorData = await response.json();
                        setError(errorData.error || 'Error starting conversation');
                    }
                } catch (error) {
                    console.error('Error starting chat:', error);
                    setError('Error starting conversation: ' + error.message);
                }
            }
        }
    };

    // Función para obtener solo los profesores que NO tienen conversación activa
    const getTeachersWithoutChats = () => {
        const teacherIdsWithChats = chatRooms.map(room => room.teacher.id);
        return teachers.filter(teacher => !teacherIdsWithChats.includes(teacher.id));
    };

    // Función para formatear tiempo relativo
    const formatRelativeTime = (timestamp) => {
        if (!timestamp) return '';
        
        const now = new Date();
        const date = new Date(timestamp);
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);
        
        if (diffMins < 1) return 'just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;
        
        return date.toLocaleDateString();
    };

    const sendMessage = async () => {
        if ((!newMessage.trim() && !selectedFile) || !activeRoom) {
            setError('Please add a message or attach a file');
            return;
        }

        try {
            setLoading(prev => ({ ...prev, sending: true }));
            setError(null);
            const token = localStorage.getItem('token');
            
            const formData = new FormData();
            formData.append('room_id', activeRoom.id);
            formData.append('content', newMessage || '');
            
            if (selectedFile) {
                formData.append('file', selectedFile);
            }

            const response = await fetch('https://manelteacher.pythonanywhere.com/api/chat/messages/', {
                method: 'POST',
                headers: {
                    'Authorization': `Token ${token}`
                },
                body: formData
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || errorData.detail || `Error ${response.status}: ${response.statusText}`);
            }

            const responseData = await response.json();
            
            setNewMessage('');
            setSelectedFile(null);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
            
            const newMessageObj = {
                ...responseData,
                file_name: responseData.file_name || (selectedFile ? selectedFile.name : null),
                file: responseData.file,
                file_size: responseData.file_size
            };
            
            updateLastMessageInChats(newMessageObj);
            
            console.log('ChatComponent: Disparando evento message-sent (desde sendMessage)');
            eventEmitter.emit('message-sent');
            
        } catch (error) {
            console.error('Error sending message:', error);
            setError('Error sending message: ' + error.message);
        } finally {
            setLoading(prev => ({ ...prev, sending: false }));
        }
    };

    // Ordenar chats por último mensaje (más reciente primero)
    const getSortedChatRooms = () => {
        return [...chatRooms].sort((a, b) => {
            const aTime = a.last_message ? new Date(a.last_message.created_at) : new Date(a.updated_at);
            const bTime = b.last_message ? new Date(b.last_message.created_at) : new Date(b.updated_at);
            return bTime - aTime;
        });
    };

    // Ordenar estudiantes por último mensaje (más reciente primero)
    const getSortedStudents = () => {
        return [...students].sort((a, b) => {
            const aTime = a.last_interaction ? new Date(a.last_interaction) : new Date(0);
            const bTime = b.last_interaction ? new Date(b.last_interaction) : new Date(0);
            return bTime - aTime;
        });
    };

    // Ordenar TODOS los estudiantes por nombre
    const getSortedAllStudents = () => {
        return [...allStudents].sort((a, b) => {
            // Primero los que tienen chat, luego los que no
            if (a.has_chat && !b.has_chat) return -1;
            if (!a.has_chat && b.has_chat) return 1;
            
            // Luego por nombre de usuario
            return a.username.localeCompare(b.username);
        });
    };

    // Filter users based on search term
    const filteredStudents = getSortedStudents().filter(student => 
        student.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const filteredAllStudents = getSortedAllStudents().filter(student => 
        student.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const filteredTeachers = teachers.filter(teacher => 
        teacher.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        teacher.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const filteredChatRooms = getSortedChatRooms().filter(room => 
        (currentUser.role === 'teacher' 
            ? room.student.username.toLowerCase().includes(searchTerm.toLowerCase())
            : room.teacher.username.toLowerCase().includes(searchTerm.toLowerCase())
        )
    );

    // Resto de funciones auxiliares
    const deleteMessage = async (messageId) => {
        try {
            setLoading(prev => ({ ...prev, deleting: true }));
            setError(null);
            const token = localStorage.getItem('token');
            
            const response = await fetch(`https://manelteacher.pythonanywhere.com/api/chat/messages/${messageId}/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Token ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.detail || `Error ${response.status}: ${response.statusText}`);
            }

            setMessages(prev => prev.filter(msg => msg.id !== messageId));
            setShowDeleteConfirm(null);
            
            console.log('ChatComponent: Disparando evento chat-rooms-updated (desde deleteMessage)');
            eventEmitter.emit('chat-rooms-updated');
            
        } catch (error) {
            console.error('Error deleting message:', error);
            setError('Error deleting message: ' + error.message);
        } finally {
            setLoading(prev => ({ ...prev, deleting: false }));
        }
    };

    const handleFileSelect = (event) => {
        const file = event.target.files[0];
        if (file) {
            if (file.size > 10 * 1024 * 1024) {
                setError('File is too large. Maximum 10MB.');
                return;
            }
            setSelectedFile(file);
            setError(null);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const clearError = () => {
        setError(null);
    };

    const downloadFile = async (message) => {
        try {
            const token = localStorage.getItem('token');
            
            const response = await fetch(`https://manelteacher.pythonanywhere.com/api/chat/download/${message.id}/`, {
                headers: {
                    'Authorization': `Token ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Error downloading file');
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            
            const fileName = message.file_name || 
                           (message.file ? message.file.split('/').pop() : 'download');
            a.download = fileName;
            
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            
        } catch (error) {
            console.error('Error downloading file:', error);
            if (message.file) {
                const downloadUrl = `http://127.0.0.1:8000${message.file}`;
                window.open(downloadUrl, '_blank');
            } else {
                setError('Error downloading file: ' + error.message);
            }
        }
    };

    const getFileIcon = (fileName) => {
        if (!fileName) return '📄';
        
        const extension = fileName.split('.').pop().toLowerCase();
        const fileIcons = {
            'pdf': '📕',
            'doc': '📘',
            'docx': '📘',
            'xls': '📗',
            'xlsx': '📗',
            'ppt': '📙',
            'pptx': '📙',
            'jpg': '🖼️',
            'jpeg': '🖼️',
            'png': '🖼️',
            'gif': '🖼️',
            'mp4': '🎥',
            'avi': '🎥',
            'mov': '🎥',
            'mp3': '🎵',
            'wav': '🎵',
            'zip': '📦',
            'rar': '📦'
        };
        
        return fileIcons[extension] || '📄';
    };

    const getFileName = (message) => {
        if (message.file_name) {
            return message.file_name;
        }
        
        if (message.file) {
            const urlParts = message.file.split('/');
            return urlParts[urlParts.length - 1];
        }
        
        return 'File';
    };

    const getFileSize = (message) => {
        if (message.file_size) {
            return Math.round(message.file_size / 1024);
        }
        return 'Unknown';
    };

    const formatMessageTime = (timestamp) => {
        const messageDate = new Date(timestamp);
        const now = new Date();
        const diffInHours = (now - messageDate) / (1000 * 60 * 60);
        
        if (diffInHours < 24) {
            return messageDate.toLocaleTimeString([], { 
                hour: '2-digit', 
                minute: '2-digit' 
            });
        } else {
            return messageDate.toLocaleDateString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        }
    };

    const canDeleteMessage = (message) => {
        return message.sender.id === currentUser.id;
    };

    if (!currentUser) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="text-lg text-gray-600">Loading user...</div>
            </div>
        );
    }

    const teachersWithoutChats = getTeachersWithoutChats();
    const sortedChatRooms = getSortedChatRooms();

    // Mostrar siempre la lista de conversaciones primero
    // Solo en móvil, cuando se selecciona un chat, se oculta la lista
    const shouldShowChat = activeRoom && isMobile;
    const shouldShowList = !activeRoom || !isMobile;

    return (
        <div className="flex flex-col md:flex-row h-[80vh] bg-white rounded-lg border border-black">
            
            {/* Error Message */}
            {error && (
                <div className="fixed top-4 right-4 bg-red-50 border border-black text-red-700 px-4 py-3 rounded-lg shadow-lg z-50 max-w-xs md:max-w-md">
                    <div className="flex justify-between items-center">
                        <span className="text-xs md:text-sm">{error}</span>
                        <button onClick={clearError} className="text-red-500 hover:text-red-700 ml-2 md:ml-4">
                            ×
                        </button>
                    </div>
                </div>
            )}

            {/* Modal de Confirmación para Eliminar */}
            {showDeleteConfirm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg p-4 md:p-6 w-full max-w-sm">
                        <h3 className="text-lg font-semibold text-gray-900 mb ot-2">
                            Delete Message
                        </h3>
                        <p className="text-gray-600 mb-4 text-sm md:text-base">
                            Are you sure you want to delete this message? This action cannot be undone.
                        </p>
                        <div className="flex justify-end space-x-2 md:space-x-3">
                            <button
                                onClick={() => setShowDeleteConfirm(null)}
                                className="px-3 md:px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => deleteMessage(showDeleteConfirm)}
                                disabled={loading.deleting}
                                className="px-3 md:px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-red-400 transition-colors flex items-center space-x-2 text-sm"
                            >
                                {loading.deleting ? (
                                    <>
                                        <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        <span>Deleting...</span>
                                    </>
                                ) : (
                                    <span>Delete</span>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Lista de Conversaciones - Siempre visible en desktop, oculta en móvil cuando hay chat activo */}
            <div className={`
                ${shouldShowList ? 'flex' : 'hidden'} md:flex
                w-full md:w-80 flex-col border-r border-black
            `}>
                <div className="p-4 md:p-6 border-b border-black">
                    <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-4">
                        {currentUser.role === 'teacher' ? 'Students' : 'My Conversations'}
                    </h2>
                    
                    {/* Search Bar */}
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Search users..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50 text-sm md:text-base"
                        />
                        <div className="absolute right-3 top-2.5 text-gray-400">
                            🔍
                        </div>
                    </div>
                    
                    {(loading.rooms || loading.students || loading.allStudents || loading.teachers) && (
                        <div className="text-sm text-gray-500 mt-2">Loading...</div>
                    )}
                </div>

                {/* LISTA DE CONVERSACIONES */}
                <div className="flex-1 overflow-y-auto">
                    {currentUser.role === 'teacher' ? (
                        <>
                            {/* Tabs para alternar entre todos los estudiantes y solo con conversación */}
                            <div className="flex border-b border-gray-200">
                                <button
                                    onClick={() => setShowAllStudents(false)}
                                    className={`flex-1 py-3 text-sm font-medium ${
                                        !showAllStudents 
                                        ? 'text-blue-600 border-b-2 border-blue-600' 
                                        : 'text-gray-500 hover:text-gray-700'
                                    }`}
                                >
                                    With Chats ({filteredStudents.length})
                                </button>
                                <button
                                    onClick={() => setShowAllStudents(true)}
                                    className={`flex-1 py-3 text-sm font-medium ${
                                        showAllStudents 
                                        ? 'text-blue-600 border-b-2 border-blue-600' 
                                        : 'text-gray-500 hover:text-gray-700'
                                    }`}
                                >
                                    All Students ({filteredAllStudents.length})
                                </button>
                            </div>

                            {/* Mostrar lista según selección */}
                            {!showAllStudents ? (
                                // Lista de estudiantes CON conversación
                                <div className="flex-1 overflow-y-auto">
                                    {loading.students ? (
                                        <div className="p-4 text-center text-gray-500">
                                            Loading students with conversations...
                                        </div>
                                    ) : filteredStudents.length === 0 ? (
                                        <div className="p-6 text-center text-gray-500">
                                            <div className="text-4xl mb-2">💬</div>
                                            <p className="text-sm">No conversations yet</p>
                                            <button
                                                onClick={() => setShowAllStudents(true)}
                                                className="mt-2 text-blue-600 hover:text-blue-800 text-sm font-medium"
                                            >
                                                View all students
                                            </button>
                                        </div>
                                    ) : (
                                        <div>
                                            {filteredStudents.map(student => (
                                                <div 
                                                    key={student.id}
                                                    className={`p-4 border-b border-gray-100 cursor-pointer transition-colors hover:bg-gray-50 ${
                                                        activeRoom?.student?.id === student.id 
                                                        ? 'bg-blue-50 border-l-4 border-l-blue-600' 
                                                        : 'bg-transparent'
                                                    }`}
                                                    onClick={() => selectStudent(student)}
                                                >
                                                    <div className="flex justify-between items-start">
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center">
                                                                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-sm font-bold mr-3">
                                                                    {student.username.charAt(0).toUpperCase()}
                                                                </div>
                                                                <div>
                                                                    <h3 className="font-semibold text-gray-900 text-sm truncate">
                                                                        {student.username}
                                                                    </h3>
                                                                    <p className="text-gray-600 text-xs mt-1 truncate">{student.email}</p>
                                                                </div>
                                                            </div>
                                                            {student.last_message && (
                                                                <div className="mt-2 ml-11">
                                                                    <p className="text-gray-500 text-xs truncate">
                                                                        {student.last_message.content 
                                                                            ? (student.last_message.content.length > 50 
                                                                                ? student.last_message.content.substring(0, 50) + '...' 
                                                                                : student.last_message.content)
                                                                            : '📎 File'
                                                                        }
                                                                    </p>
                                                                    {student.last_interaction && (
                                                                        <p className="text-gray-400 text-xs mt-1">
                                                                            {formatRelativeTime(student.last_interaction)}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="flex flex-col items-end">
                                                            {student.unread_messages > 0 && (
                                                                <span className="bg-red-500 text-white text-xs rounded-full px-2 py-1 min-w-6 h-6 flex items-center justify-center mb-1">
                                                                    {student.unread_messages > 99 ? '99+' : student.unread_messages}
                                                                </span>
                                                            )}
                                                            {student.has_chat && !student.unread_messages && student.last_interaction && (
                                                                <span className="text-gray-400 text-xs whitespace-nowrap">
                                                                    {formatRelativeTime(student.last_interaction)}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                // Lista de TODOS los estudiantes
                                <div className="flex-1 overflow-y-auto">
                                    {loading.allStudents ? (
                                        <div className="p-4 text-center text-gray-500">
                                            Loading all students...
                                        </div>
                                    ) : filteredAllStudents.length === 0 ? (
                                        <div className="p-6 text-center text-gray-500">
                                            <div className="text-4xl mb-2">👥</div>
                                            <p className="text-sm">No students registered</p>
                                        </div>
                                    ) : (
                                        <div>
                                            {filteredAllStudents.map(student => (
                                                <div 
                                                    key={student.id}
                                                    className={`p-4 border-b border-gray-100 cursor-pointer transition-colors hover:bg-gray-50 ${
                                                        activeRoom?.student?.id === student.id 
                                                        ? 'bg-blue-50 border-l-4 border-l-blue-600' 
                                                        : 'bg-transparent'
                                                    } ${!student.has_chat ? 'opacity-75' : ''}`}
                                                    onClick={() => selectStudent(student)}
                                                >
                                                    <div className="flex justify-between items-start">
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center">
                                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold mr-3 ${
                                                                    student.has_chat 
                                                                    ? 'bg-green-100 text-green-600' 
                                                                    : 'bg-gray-100 text-gray-500'
                                                                }`}>
                                                                    {student.username.charAt(0).toUpperCase()}
                                                                </div>
                                                                <div>
                                                                    <h3 className="font-semibold text-gray-900 text-sm truncate">
                                                                        {student.username}
                                                                        {!student.has_chat && (
                                                                            <span className="ml-2 text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                                                                                No chat
                                                                            </span>
                                                                        )}
                                                                    </h3>
                                                                    <p className="text-gray-600 text-xs mt-1 truncate">{student.email}</p>
                                                                    {student.country && (
                                                                        <p className="text-gray-500 text-xs mt-1">📍 {student.country}</p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            {student.has_chat ? (
                                                                <div className="mt-2 ml-11">
                                                                    {student.last_message ? (
                                                                        <>
                                                                            <p className="text-gray-500 text-xs truncate">
                                                                                {student.last_message.content 
                                                                                    ? (student.last_message.content.length > 40 
                                                                                        ? student.last_message.content.substring(0, 40) + '...' 
                                                                                        : student.last_message.content)
                                                                                    : '📎 File'
                                                                                }
                                                                            </p>
                                                                            {student.last_interaction && (
                                                                                <p className="text-gray-400 text-xs mt-1">
                                                                                    Last active: {formatRelativeTime(student.last_interaction)}
                                                                                </p>
                                                                            )}
                                                                        </>
                                                                    ) : (
                                                                        <p className="text-gray-400 text-xs italic">No messages yet</p>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <div className="mt-2 ml-11">
                                                                    <p className="text-blue-500 text-xs font-medium">
                                                                        Waiting for student to start conversation
                                                                    </p>
                                                                    {student.date_joined && (
                                                                        <p className="text-gray-400 text-xs mt-1">
                                                                            Joined: {new Date(student.date_joined).toLocaleDateString()}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="flex flex-col items-end">
                                                            {student.unread_messages > 0 && (
                                                                <span className="bg-red-500 text-white text-xs rounded-full px-2 py-1 min-w-6 h-6 flex items-center justify-center mb-1">
                                                                    {student.unread_messages > 99 ? '99+' : student.unread_messages}
                                                                </span>
                                                            )}
                                                            {!student.has_chat && (
                                                                <span className="text-gray-400 text-xs">👤</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    ) : (
                        // VISTA PARA ALUMNOS (sin cambios)
                        <>
                            {/* Existing Conversations */}
                            {filteredChatRooms.length > 0 && (
                                <div className="border-b border-gray-200">
                                    <div className="p-4 bg-gray-50">
                                        <h3 className="text-sm font-semibold text-gray-700">Active Conversations</h3>
                                    </div>
                                    {filteredChatRooms.map(room => (
                                        <div 
                                            key={room.id}
                                            className={`p-4 border-b border-gray-100 cursor-pointer transition-colors hover:bg-gray-50 ${
                                                activeRoom?.id === room.id 
                                                ? 'bg-blue-50 border-l-4 border-l-blue-600' 
                                                : 'bg-transparent'
                                            }`}
                                            onClick={() => selectRoom(room)}
                                        >
                                            <div className="flex justify-between items-start">
                                                <div className="flex-1 min-w-0">
                                                    <h3 className="font-semibold text-gray-900 text-sm truncate">
                                                        {room.teacher.username}
                                                    </h3>
                                                    <p className="text-gray-600 text-xs mt-1 truncate">{room.teacher.email}</p>
                                                    {room.last_message && (
                                                        <p className="text-gray-500 text-xs mt-2 truncate">
                                                            {room.last_message.content || '📎 File'}
                                                        </p>
                                                    )}
                                                </div>
                                                {room.unread_count > 0 && (
                                                    <span className="bg-red-500 text-white text-xs rounded-full px-2 py-1 min-w-6 h-6 flex items-center justify-center flex-shrink-0">
                                                        {room.unread_count > 99 ? '99+' : room.unread_count}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                            
                            {/* Teachers without active conversations */}
                            {teachersWithoutChats.length > 0 && (
                                <div className={filteredChatRooms.length > 0 ? "border-t border-gray-200" : ""}>
                                    <div className="p-4 bg-gray-50">
                                        <h3 className="text-sm font-semibold text-gray-700">
                                            {filteredChatRooms.length > 0 ? 'Other Teachers' : 'All Teachers'}
                                        </h3>
                                    </div>
                                    {teachersWithoutChats
                                        .filter(teacher => 
                                            teacher.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                            teacher.email.toLowerCase().includes(searchTerm.toLowerCase())
                                        )
                                        .map(teacher => (
                                        <div 
                                            key={teacher.id}
                                            className={`p-4 border-b border-gray-100 cursor-pointer transition-colors hover:bg-gray-50 ${
                                                activeRoom?.teacher?.id === teacher.id 
                                                ? 'bg-blue-50 border-l-4 border-l-blue-600' 
                                                : 'bg-transparent'
                                            }`}
                                            onClick={() => selectTeacher(teacher)}
                                        >
                                            <div className="flex-1 min-w-0">
                                                <h3 className="font-semibold text-gray-900 text-sm truncate">
                                                    {teacher.username}
                                                </h3>
                                                <p className="text-gray-600 text-xs mt-1 truncate">{teacher.email}</p>
                                                <p className="text-blue-500 text-xs mt-2 font-medium truncate">
                                                    Click to start conversation
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {filteredChatRooms.length === 0 && teachersWithoutChats.length === 0 && !loading.teachers && (
                                <div className="p-6 text-center text-gray-500">
                                    <div className="text-4xl mb-2">👨‍🏫</div>
                                    <p className="text-sm">No teachers found</p>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Chat Area - Oculta en móvil cuando no hay chat seleccionado */}
            <div className={`
                ${shouldShowChat ? 'flex' : 'hidden md:flex'}
                flex-1 flex-col h-full
                ${isMobile && activeRoom ? 'fixed inset-0 z-40 bg-white' : 'relative'}
            `}>
                {activeRoom ? (
                    <>
                        {/* Header del Chat en Móvil */}
                        {isMobile && (
                            <div className="flex items-center p-4 border-b border-gray-200 bg-white">
                                <button
                                    onClick={() => setActiveRoom(null)}
                                    className="mr-3 text-gray-600 hover:text-gray-900 p-2"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                    </svg>
                                </button>
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-base font-semibold text-gray-900 truncate">
                                        {currentUser.role === 'teacher' 
                                            ? activeRoom.student?.username || 'Student'
                                            : activeRoom.teacher?.username || 'Teacher'
                                        }
                                    </h3>
                                    <p className="text-gray-600 text-xs truncate">
                                        {currentUser.role === 'teacher' 
                                            ? activeRoom.student?.email 
                                            : activeRoom.teacher?.email
                                        }
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Header del Chat en Desktop */}
                        {!isMobile && (
                            <div className="p-4 md:p-6 border-b border-gray-200 bg-white">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900">
                                            {currentUser.role === 'teacher' 
                                                ? `Chat with ${activeRoom.student?.username || 'Student'}`
                                                : `Chat with ${activeRoom.teacher?.username || 'Teacher'}`
                                            }
                                        </h3>
                                        <p className="text-gray-600 text-sm mt-1">
                                            {currentUser.role === 'teacher' 
                                                ? activeRoom.student?.email 
                                                : activeRoom.teacher?.email
                                            }
                                        </p>
                                    </div>
                                    <button 
                                        onClick={() => setActiveRoom(null)}
                                        className="text-gray-400 hover:text-gray-600 transition-colors p-2 rounded-full hover:bg-gray-100 md:hidden"
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Messages */}
                        <div 
                            ref={messagesContainerRef}
                            className="flex-1 overflow-y-auto p-4 md:p-6"
                        >
                            {loading.messages ? (
                                <div className="flex justify-center items-center h-full">
                                    <div className="text-gray-500">Loading messages...</div>
                                </div>
                            ) : messages.length === 0 ? (
                                <div className="flex justify-center items-center h-full text-gray-500">
                                    <div className="text-center">
                                        <div className="text-4xl md:text-6xl mb-4">💬</div>
                                        <p className="text-base md:text-lg font-medium text-gray-900">No messages yet</p>
                                        <p className="text-xs md:text-sm text-gray-600 mt-1">Be the first to send a message</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-3 md:space-y-4">
                                    {messages.map(message => (
                                        <div 
                                            key={message.id}
                                            className={`flex ${message.sender.id === currentUser.id ? 'justify-end' : 'justify-start'}`}
                                        >
                                            <div 
                                                className={`max-w-[85%] md:max-w-[70%] rounded-2xl px-3 md:px-4 py-2 md:py-3 relative group ${
                                                    message.sender.id === currentUser.id 
                                                    ? 'bg-blue-500 text-white rounded-br-none' 
                                                    : 'bg-gray-100 text-gray-900 rounded-bl-none'
                                                }`}
                                            >
                                                {canDeleteMessage(message) && (
                                                    <button
                                                        onClick={() => setShowDeleteConfirm(message.id)}
                                                        className="absolute -top-1 md:-top-2 -right-1 md:-right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-red-600"
                                                        title="Delete message"
                                                    >
                                                        <svg className="w-2 h-2 md:w-3 md:h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                        </svg>
                                                    </button>
                                                )}
                                                
                                                <div className={`text-xs font-medium ${
                                                    message.sender.id === currentUser.id ? 'text-blue-100' : 'text-gray-500'
                                                }`}>
                                                    {message.sender.username}
                                                </div>
                                                
                                                {message.content && (
                                                    <div className="mt-1 whitespace-pre-wrap text-sm md:text-base">
                                                        {message.content}
                                                    </div>
                                                )}
                                                
                                                {message.file && (
                                                    <div className={`mt-2 md:mt-3 p-2 md:p-3 rounded-lg ${
                                                        message.sender.id === currentUser.id 
                                                        ? 'bg-blue-400 bg-opacity-30' 
                                                        : 'bg-white border border-gray-200'
                                                    }`}>
                                                        <div className="flex items-center space-x-2 md:space-x-3">
                                                            <span className="text-xl md:text-2xl">
                                                                {getFileIcon(getFileName(message))}
                                                            </span>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-xs md:text-sm font-medium truncate">
                                                                    {getFileName(message)}
                                                                </p>
                                                                <p className={`text-xs ${
                                                                    message.sender.id === currentUser.id ? 'text-blue-100' : 'text-gray-600'
                                                                }`}>
                                                                    {getFileSize(message)} KB
                                                                </p>
                                                            </div>
                                                            <button
                                                                onClick={() => downloadFile(message)}
                                                                className={`flex-shrink-0 px-2 md:px-3 py-1 md:py-2 rounded-lg text-xs md:text-sm font-medium transition-colors flex items-center space-x-1 ${
                                                                    message.sender.id === currentUser.id 
                                                                    ? 'bg-white hover:bg-gray-100 text-blue-600' 
                                                                    : 'bg-blue-500 hover:bg-blue-600 text-white'
                                                                }`}
                                                            >
                                                                <svg className="w-3 h-3 md:w-4 md:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                                </svg>
                                                                <span className="hidden md:inline">Download</span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                                
                                                <div className={`text-xs mt-1 md:mt-2 ${
                                                    message.sender.id === currentUser.id ? 'text-blue-200' : 'text-gray-400'
                                                }`}>
                                                    {formatMessageTime(message.created_at)}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    <div ref={messagesEndRef} />
                                </div>
                            )}
                        </div>

                        {/* Input Area */}
                        <div className="border-t border-gray-200 bg-white p-4 md:p-6">
                            <div className="flex items-end space-x-2 md:space-x-4">
                                <button 
                                    onClick={() => fileInputRef.current?.click()}
                                    className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors p-2 rounded-full hover:bg-gray-100"
                                    title="Attach file"
                                >
                                    <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                                    </svg>
                                </button>
                                
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={handleFileSelect}
                                    className="hidden"
                                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.mp4,.mp3,.zip,.rar"
                                />
                                
                                {selectedFile && (
                                    <div className="flex items-center space-x-1 md:space-x-2 bg-blue-50 rounded-lg px-2 md:px-3 py-1 md:py-2 border border-blue-200 flex-1 md:flex-none">
                                        <span className="text-xs md:text-sm text-blue-700 font-medium truncate">{selectedFile.name}</span>
                                        <button 
                                            onClick={() => {
                                                setSelectedFile(null);
                                                if (fileInputRef.current) {
                                                    fileInputRef.current.value = '';
                                                }
                                            }}
                                            className="text-blue-500 hover:text-blue-700 p-1 rounded-full hover:bg-blue-100 flex-shrink-0"
                                        >
                                            <svg className="w-3 h-3 md:w-4 md:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>
                                )}
                                
                                <div className="flex-1 relative">
                                    <textarea
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        onKeyPress={handleKeyPress}
                                        placeholder="Type your message..."
                                        className="w-full border border-gray-300 rounded-lg px-3 md:px-4 py-2 md:py-3 pr-10 md:pr-12 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none bg-white transition-colors text-sm md:text-base"
                                        rows="1"
                                        disabled={loading.sending}
                                    />
                                </div>
                                
                                <button 
                                    onClick={sendMessage}
                                    disabled={(!newMessage.trim() && !selectedFile) || loading.sending || !activeRoom}
                                    className="bg-blue-600 text-white px-3 md:px-6 py-2 md:py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium flex items-center space-x-1 md:space-x-2 text-sm md:text-base"
                                >
                                    {loading.sending ? (
                                        <>
                                            <svg className="animate-spin h-3 w-3 md:h-4 md:w-4 text-white" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            <span className="hidden md:inline">Sending...</span>
                                        </>
                                    ) : (
                                        <span className="hidden md:inline">Send</span>
                                    )}
                                    {!loading.sending && (
                                        <svg className="w-4 h-4 md:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                        </svg>
                                    )}
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    // Vista cuando no hay chat seleccionado (solo en desktop)
                    <div className="hidden md:flex flex-1 items-center justify-center bg-gray-50">
                        <div className="text-center">
                            <div className="text-8xl mb-6 text-gray-300">💬</div>
                            <h3 className="text-2xl font-bold text-gray-900 mb-2">
                                {currentUser.role === 'teacher' 
                                    ? 'Select a student to chat'
                                    : 'Select a conversation to chat'
                                }
                            </h3>
                            <p className="text-gray-600 max-w-md">
                                Choose a conversation from the list to start messaging
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ChatComponent;