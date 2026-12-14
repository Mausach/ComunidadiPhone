// src/Pages/Ceo/Componentes/EquiposUnificados.jsx

import React, { useState, useEffect, useRef } from 'react';
import { Container, Row, Col, Card, Form, InputGroup, Badge, Button, Spinner, Alert, Modal, Table } from 'react-bootstrap';
import { listarEquipos, crearEquipoStock, crearEquipoCanje, editarEquipo, eliminarEquipo } from '../Helpers/stockunicoapi';

const localidades = ['santiago capital', 'la banda', 'añatuya', 'monte quemado'];
const estadosEquipo = ['sellado', 'semi nuevo', 'reacondicionado', 'exhibicion', 'bueno', 'regular', 'malo'];

const tiposBloqueo = [
    { value: 'icloud', label: 'iCloud', icon: 'bi-apple' },
    { value: 'mdm', label: 'MDM', icon: 'bi-shield-lock' },
    { value: 'google', label: 'Google / FRP', icon: 'bi-google' },
    { value: 'samsung', label: 'Samsung', icon: 'bi-phone' },
    { value: 'otro', label: 'Otro', icon: 'bi-three-dots' }
];

const accesoriosSugeridos = [
    'Cargador', 'Cable USB-C', 'Cable Lightning', 'Auriculares',
    'Caja original', 'Manual', 'Funda', 'Protector de pantalla',
    'Adaptador de corriente', 'SIM card'
];

const bloqueoInicial = () => ({ tieneSistema: false, estaBloqueado: false, tipo: '' });

export const EquiposUnificados = () => {
    const [equipos, setEquipos] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [cargandoMas, setCargandoMas] = useState(false);
    const [error, setError] = useState('');
    const [alert, setAlert] = useState({ show: false, message: '', variant: 'danger' });
    const alertRef = useRef(null);

    const [totales, setTotales] = useState({
        totalCostoStock: 0, totalVentaStock: 0, totalTasadoCanje: 0,
        totalVentaGeneral: 0, totalStockCantidad: 0, totalCanjeCantidad: 0
    });

    const [pagina, setPagina] = useState(1);
    const [hayMas, setHayMas] = useState(false);
    const [restantes, setRestantes] = useState(0);
    const [totalEquipos, setTotalEquipos] = useState(0);

    const [busqueda, setBusqueda] = useState('');
    const [filtroOrigen, setFiltroOrigen] = useState('todos');
    const [filtroEstado, setFiltroEstado] = useState('todos');
    const [filtroDisponible, setFiltroDisponible] = useState('todas');
    const [filtroLocalidad, setFiltroLocalidad] = useState('todas');
    const [filtroBloqueo, setFiltroBloqueo] = useState('todos');

    const [showModal, setShowModal] = useState(false);
    const [equipoEditar, setEquipoEditar] = useState(null);
    const [tipoEquipo, setTipoEquipo] = useState('stock');

    // 👇 formData con flag esVendido
    const [formData, setFormData] = useState({
        nombre: '', modelo: '', capacidad: '', imei: '', color: '', bateria: '',
        serie: '', ios: '', accesorios: [], localidad: '', estado: 'sellado',
        precioCompra: 0, precioVenta: 0, valorTasado: 0,
        proveedor: { nombre: '', telefono: '', email: '', factura: '' },
        ventaOrigen: '', disponible: true,
        bloqueo: bloqueoInicial(),
        esVendido: false   // 👈 FLAG CLAVE
    });
    const [saving, setSaving] = useState(false);
    const [nuevoAccesorio, setNuevoAccesorio] = useState('');

    const [showDelete, setShowDelete] = useState(false);
    const [equipoEliminar, setEquipoEliminar] = useState(null);

    const [showDetalleModal, setShowDetalleModal] = useState(false);
    const [detalleData, setDetalleData] = useState(null);
    const [tipoDetalle, setTipoDetalle] = useState('');
    const [equipoContexto, setEquipoContexto] = useState(null);

    const [showNotasModal, setShowNotasModal] = useState(false);
    const [equipoNotas, setEquipoNotas] = useState(null);

    useEffect(() => { cargarDatos(1); }, []);

    // ==========================================
    // CARGA
    // ==========================================
    const cargarDatos = async (paginaSolicitada = 1) => {
        setIsLoading(true);
        setError('');
        try {
            const data = await listarEquipos({
                pagina: paginaSolicitada, limite: 50,
                ...(busqueda.trim() && { nombre: busqueda.trim() }),
                ...(filtroOrigen !== 'todos' && { origen: filtroOrigen }),
                ...(filtroEstado !== 'todos' && { estado: filtroEstado }),
                ...(filtroDisponible !== 'todas' && { disponible: filtroDisponible }),
                ...(filtroLocalidad !== 'todas' && { localidad: filtroLocalidad })
            });
            const equiposData = data?.data?.equipos || [];
            setEquipos(Array.isArray(equiposData) ? equiposData : []);
            const pag = data?.data?.paginacion || {};
            setHayMas(pag.hayMas || false);
            setRestantes(pag.restantes || 0);
            setTotalEquipos(pag.total || 0);
            setPagina(paginaSolicitada);
            setTotales(data?.data?.totales || {});
        } catch (err) {
            setError(err.message || 'Error al cargar los equipos');
            setEquipos([]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCargarMas = async () => {
        setCargandoMas(true);
        try {
            const data = await listarEquipos({
                pagina: pagina + 1, limite: 50,
                ...(busqueda.trim() && { nombre: busqueda.trim() }),
                ...(filtroOrigen !== 'todos' && { origen: filtroOrigen }),
                ...(filtroEstado !== 'todos' && { estado: filtroEstado }),
                ...(filtroDisponible !== 'todas' && { disponible: filtroDisponible }),
                ...(filtroLocalidad !== 'todas' && { localidad: filtroLocalidad })
            });
            const nuevos = data?.data?.equipos || [];
            setEquipos(prev => [...prev, ...(Array.isArray(nuevos) ? nuevos : [])]);
            const pag = data?.data?.paginacion || {};
            setHayMas(pag.hayMas || false);
            setRestantes(pag.restantes || 0);
            setPagina(pagina + 1);
            setTotales(data?.data?.totales || {});
        } catch (err) {
            setError(err.message || 'Error al cargar más equipos');
        } finally {
            setCargandoMas(false);
        }
    };

    const handleBuscar = () => cargarDatos(1);

    const handleLimpiar = () => {
        setBusqueda(''); setFiltroOrigen('todos'); setFiltroEstado('todos');
        setFiltroDisponible('todas'); setFiltroLocalidad('todas'); setFiltroBloqueo('todos');
        cargarDatos(1);
    };

    const showAlert = (message, variant = 'danger') => {
        setAlert({ show: true, message, variant });
        setTimeout(() => {
            if (alertRef.current) alertRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
        setTimeout(() => setAlert({ show: false, message: '', variant: 'danger' }), 5000);
    };

    // ==========================================
    // CREAR / EDITAR
    // ==========================================
    const handleCrear = (tipo = 'stock') => {
        setEquipoEditar(null); setTipoEquipo(tipo);
        setFormData({
            nombre: '', modelo: '', capacidad: '', imei: '', color: '', bateria: '',
            serie: '', ios: '', accesorios: [], localidad: '',
            estado: tipo === 'stock' ? 'sellado' : 'bueno',
            precioCompra: 0, precioVenta: 0, valorTasado: 0,
            proveedor: { nombre: '', telefono: '', email: '', factura: '' },
            ventaOrigen: '', disponible: true,
            bloqueo: bloqueoInicial(),
            esVendido: false
        });
        setNuevoAccesorio('');
        setShowModal(true);
    };

    // 👇 CLAVE: calcular esVendido de forma tolerante
    const handleEditar = (equipo) => {
        // Debug para confirmar qué trae el listado
        console.log('🔍 Equipo a editar:', {
            _id: equipo._id,
            nombre: equipo.nombre,
            disponible: equipo.disponible,
            ventaAsociada: equipo.ventaAsociada,
            fechaVenta: equipo.fechaVenta
        });

        // 👇 tolerante: cualquiera de las 3 condiciones
        const esVendido = !!(
            equipo.ventaAsociada ||
            equipo.fechaVenta ||
            equipo.disponible === false
        );

        console.log('🔍 ¿esVendido?', esVendido);

        setEquipoEditar(equipo);
        setTipoEquipo(equipo.origen);
        setFormData({
            nombre: equipo.nombre || '',
            modelo: equipo.modelo || '',
            capacidad: equipo.capacidad || '',
            imei: equipo.imei || '',
            color: equipo.color || '',
            bateria: equipo.bateria || '',
            serie: equipo.serie || '',
            ios: equipo.ios || '',
            accesorios: equipo.accesorios || [],
            localidad: equipo.localidad || '',
            estado: equipo.estado || (equipo.origen === 'stock' ? 'sellado' : 'bueno'),
            precioCompra: equipo.precioCompra || 0,
            precioVenta: equipo.precioVenta || 0,
            valorTasado: equipo.valorTasado || 0,
            proveedor: {
                nombre: equipo.proveedor?.nombre || '',
                telefono: equipo.proveedor?.telefono || '',
                email: equipo.proveedor?.email || '',
                factura: equipo.proveedor?.factura || ''
            },
            ventaOrigen: equipo.ventaOrigen?._id || '',
            disponible: equipo.disponible !== undefined ? equipo.disponible : true,
            bloqueo: {
                tieneSistema: equipo.bloqueo?.tieneSistema || false,
                estaBloqueado: equipo.bloqueo?.estaBloqueado || false,
                tipo: equipo.bloqueo?.tipo || ''
            },
            esVendido   // 👈 flag guardado
        });
        setNuevoAccesorio('');
        setShowModal(true);
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        if (name.startsWith('proveedor.')) {
            const field = name.split('.')[1];
            setFormData(prev => ({ ...prev, proveedor: { ...prev.proveedor, [field]: value } }));
        } else if (type === 'checkbox') {
            setFormData(prev => ({ ...prev, [name]: checked }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    // ==========================================
    // BLOQUEO
    // ==========================================
    const handleToggleTieneSistema = (checked) => {
        setFormData(prev => {
            if (!checked) return { ...prev, bloqueo: { tieneSistema: false, estaBloqueado: false, tipo: '' } };
            return { ...prev, bloqueo: { ...prev.bloqueo, tieneSistema: true } };
        });
    };

    const handleToggleEstaBloqueado = (checked) => {
        setFormData(prev => {
            if (checked) return { ...prev, bloqueo: { ...prev.bloqueo, tieneSistema: true, estaBloqueado: true } };
            return { ...prev, bloqueo: { ...prev.bloqueo, estaBloqueado: false } };
        });
    };

    const handleTipoBloqueo = (value) => {
        setFormData(prev => ({ ...prev, bloqueo: { ...prev.bloqueo, tipo: value } }));
    };

    // ==========================================
    // ACCESORIOS
    // ==========================================
    const handleAgregarAccesorio = () => {
        const acc = nuevoAccesorio.trim();
        if (!acc) return;
        if (formData.accesorios.includes(acc)) return showAlert('Ese accesorio ya está en la lista', 'warning');
        setFormData(prev => ({ ...prev, accesorios: [...prev.accesorios, acc] }));
        setNuevoAccesorio('');
    };
    const handleAgregarAccesorioSugerido = (acc) => {
        if (formData.accesorios.includes(acc)) return;
        setFormData(prev => ({ ...prev, accesorios: [...prev.accesorios, acc] }));
    };
    const handleEliminarAccesorio = (index) => {
        setFormData(prev => ({ ...prev, accesorios: prev.accesorios.filter((_, i) => i !== index) }));
    };

    // ==========================================
    // 👇 GUARDAR: PAYLOAD CONDICIONAL
    // ==========================================
   const handleGuardar = async (e) => {
    e.preventDefault();

    // 👇 FIX: recalcular desde equipoEditar (más confiable)
    const esVendido = 
        Boolean(equipoEditar?.ventaAsociada) ||
        Boolean(equipoEditar?.fechaVenta) ||
        String(equipoEditar?.disponible) === 'false' ||
        formData.esVendido === true;

    console.log('🔍 esVendido (recalculado):', esVendido);
    console.log('🔍 equipoEditar:', equipoEditar);

    // Validaciones SOLO si no vendido
    if (!esVendido) {
        if (!formData.nombre.trim()) return showAlert('El nombre del equipo es obligatorio', 'warning');
        if (tipoEquipo === 'stock' && (!formData.precioVenta || formData.precioVenta <= 0)) {
            return showAlert('El precio de venta es obligatorio para stock', 'warning');
        }
        if (tipoEquipo === 'canje' && (!formData.valorTasado || formData.valorTasado <= 0)) {
            return showAlert('El valor tasado es obligatorio para canje', 'warning');
        }
        if (formData.imei.trim() && !/^\d{15}$/.test(formData.imei.trim())) {
            return showAlert('El IMEI debe tener exactamente 15 dígitos numéricos', 'warning');
        }
    }

    if (formData.bloqueo.estaBloqueado && !formData.bloqueo.tieneSistema) {
        return showAlert('No podés bloquear un equipo sin sistema de bloqueo', 'warning');
    }
    if (formData.bloqueo.tieneSistema && !formData.bloqueo.tipo) {
        return showAlert('Seleccioná un tipo de bloqueo', 'warning');
    }

    setSaving(true);
    try {
        // 👇 BASE: solo estado y bloqueo
        const payload = {
            estado: formData.estado,
            bloqueo: {
                tieneSistema: formData.bloqueo.tieneSistema,
                estaBloqueado: formData.bloqueo.estaBloqueado,
                tipo: formData.bloqueo.tipo || null
            }
        };

        // 👇 CAMPOS COMPLETOS SOLO SI NO VENDIDO
        if (!esVendido) {
            Object.assign(payload, {
                nombre: formData.nombre.trim(),
                modelo: formData.modelo.trim(),
                capacidad: formData.capacidad.trim(),
                imei: formData.imei.trim(),
                color: formData.color.trim(),
                bateria: formData.bateria.trim(),
                serie: formData.serie.trim(),
                ios: formData.ios.trim(),
                accesorios: formData.accesorios || [],
                localidad: formData.localidad
            });

            if (tipoEquipo === 'stock') {
                const pc = parseFloat(formData.precioCompra);
                const pv = parseFloat(formData.precioVenta);
                payload.precioCompra = isNaN(pc) ? 0 : pc;
                payload.precioVenta = isNaN(pv) ? 0 : pv;
                payload.proveedor = {
                    nombre: formData.proveedor.nombre.trim(),
                    telefono: formData.proveedor.telefono.trim(),
                    email: formData.proveedor.email.trim(),
                    factura: formData.proveedor.factura.trim()
                };
            } else {
                payload.valorTasado = parseFloat(formData.valorTasado) || 0;
                if (formData.ventaOrigen) payload.ventaOrigen = formData.ventaOrigen;
            }

            payload.disponible = formData.disponible;
        }

        console.log('📤 PAYLOAD FINAL:', payload);
        console.log('📤 esVendido:', esVendido);

        if (equipoEditar) {
            await editarEquipo(equipoEditar._id, payload);
            setShowModal(false);
            showAlert('Equipo actualizado correctamente', 'success');
            cargarDatos(1);
        } else {
            if (tipoEquipo === 'stock') await crearEquipoStock(payload);
            else await crearEquipoCanje(payload);
            setShowModal(false);
            showAlert('Equipo agregado correctamente', 'success');
            cargarDatos(1);
        }
    } catch (err) {
        showAlert(err.message || 'Error al guardar el equipo', 'danger');
    } finally {
        setSaving(false);
    }
};

    // ==========================================
    // ELIMINAR
    // ==========================================
    const handleEliminar = async () => {
        if (!equipoEliminar) return;
        setSaving(true);
        try {
            await eliminarEquipo(equipoEliminar._id);
            setShowDelete(false);
            setEquipoEliminar(null);
            showAlert('Equipo eliminado correctamente', 'success');
            cargarDatos(1);
        } catch (err) {
            showAlert(err.message || 'Error al eliminar el equipo', 'danger');
            setShowDelete(false);
        } finally {
            setSaving(false);
        }
    };

    // ==========================================
    // DETALLE / NOTAS
    // ==========================================
    const handleVerDetalle = (equipo, tipo) => {
        setEquipoContexto(equipo);
        if (tipo === 'ventaAsociada' && equipo.ventaAsociada) {
            setDetalleData(equipo.ventaAsociada);
            setTipoDetalle('ventaAsociada');
            setShowDetalleModal(true);
        } else if (tipo === 'ventaOrigen' && equipo.ventaOrigen) {
            setDetalleData(equipo.ventaOrigen);
            setTipoDetalle('ventaOrigen');
            setShowDetalleModal(true);
        }
    };

    const handleVerNotas = (equipo) => {
        setEquipoNotas(equipo);
        setShowNotasModal(true);
    };

    // ==========================================
    // HELPERS
    // ==========================================
    const formatoMoneda = (v) => !v && v !== 0 ? '$0' : new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 }).format(v);
    const formatoFecha = (f) => !f ? '-' : new Date(f).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });

    const badgeOrigen = (origen) => {
        if (origen === 'canje') {
            return <Badge bg="warning" text="dark" className="text-capitalize"><i className="bi bi-arrow-repeat me-1"></i>Canje</Badge>;
        }
        return <Badge bg="primary" className="text-capitalize"><i className="bi bi-box-seam me-1"></i>Stock</Badge>;
    };

    const badgeEstado = (estado) => {
        const config = {
            'sellado': 'primary', 'semi nuevo': 'info', 'reacondicionado': 'warning',
            'exhibicion': 'secondary', 'bueno': 'success', 'regular': 'warning', 'malo': 'danger'
        };
        return <Badge bg={config[estado] || 'secondary'} className="text-capitalize">{estado}</Badge>;
    };

    const badgeBloqueo = (bloqueo) => {
        if (!bloqueo?.tieneSistema) {
            return <Badge bg="light" text="dark" className="border"><i className="bi bi-dash-circle me-1"></i>Sin sistema</Badge>;
        }
        if (bloqueo.estaBloqueado) {
            const label = tiposBloqueo.find(t => t.value === bloqueo.tipo)?.label || bloqueo.tipo || 'Bloqueado';
            return <Badge bg="danger"><i className="bi bi-lock-fill me-1"></i>{label}</Badge>;
        }
        return <Badge bg="success"><i className="bi bi-unlock-fill me-1"></i>Desbloqueado</Badge>;
    };

    const badgeConducta = (conducta) => {
        const config = { 'al dia': 'success', 'cancelado': 'secondary', 'refinanciado': 'info', 'atrasado': 'warning', 'cobro judicial': 'danger', 'caducado': 'dark' };
        return <Badge bg={config[conducta] || 'secondary'}>{conducta || 'N/A'}</Badge>;
    };

    const badgeTipoNota = (tipo) => {
        const config = { 'general': 'secondary', 'importante': 'danger', 'mantenimiento': 'warning', 'reparacion': 'info' };
        return <Badge bg={config[tipo] || 'secondary'}>{tipo || 'general'}</Badge>;
    };

    const equiposFiltrados = equipos.filter(eq => {
        if (filtroBloqueo === 'todos') return true;
        if (filtroBloqueo === 'bloqueados') return eq.bloqueo?.estaBloqueado;
        if (filtroBloqueo === 'desbloqueados') return eq.bloqueo?.tieneSistema && !eq.bloqueo?.estaBloqueado;
        if (filtroBloqueo === 'sin-sistema') return !eq.bloqueo?.tieneSistema;
        return true;
    });

    if (isLoading) return (
        <div className="text-center py-5">
            <Spinner animation="border" style={{ color: '#3483FA' }} />
            <p className="text-muted mt-3">Cargando equipos...</p>
        </div>
    );

    if (error && equipos.length === 0) return (
        <Alert variant="danger" className="shadow-sm border-0" style={{ borderRadius: '8px' }}>
            <i className="bi bi-exclamation-triangle me-2"></i>{error}
            <button onClick={() => cargarDatos(1)} className="btn btn-link btn-sm ms-3" style={{ color: '#dc3545', textDecoration: 'underline' }}>
                Reintentar
            </button>
        </Alert>
    );

    return (
        <Container fluid className="py-4">
            <div className="mb-4">
                <h3 className="fw-bold" style={{ color: '#1a1a1a' }}>
                    <i className="bi bi-phone me-2" style={{ color: '#3483FA' }}></i>
                    Inventario de Equipos
                </h3>
                <p className="text-muted">
                    Administrá el inventario unificado · {totalEquipos} equipos en total
                </p>
            </div>

            {alert.show && (
                <Alert ref={alertRef} variant={alert.variant} dismissible
                    onClose={() => setAlert({ show: false, message: '', variant: 'danger' })}
                    className="shadow-sm border-0 mb-3"
                    style={{ borderRadius: '8px', position: 'sticky', top: '10px', zIndex: 999 }}>
                    <i className={`bi bi-${alert.variant === 'success' ? 'check-circle' : alert.variant === 'warning' ? 'exclamation-triangle' : 'x-circle'} me-2`}></i>
                    {alert.message}
                </Alert>
            )}

            {/* KPIs */}
            <Row className="g-3 mb-4">
                <Col xl={3} lg={6} md={6}>
                    <Card className="shadow-sm border-0 h-100" style={{ borderRadius: '12px', borderLeft: '4px solid #3483FA' }}>
                        <Card.Body>
                            <small className="text-muted d-block mb-1">Costo Total Stock</small>
                            <h4 className="fw-bold mb-0">{formatoMoneda(totales.totalCostoStock)}</h4>
                            <small className="text-muted">{totales.totalStockCantidad || 0} equipos stock</small>
                        </Card.Body>
                    </Card>
                </Col>
                <Col xl={3} lg={6} md={6}>
                    <Card className="shadow-sm border-0 h-100" style={{ borderRadius: '12px', borderLeft: '4px solid #198754' }}>
                        <Card.Body>
                            <small className="text-muted d-block mb-1">Venta Total Stock</small>
                            <h4 className="fw-bold mb-0" style={{ color: '#198754' }}>{formatoMoneda(totales.totalVentaStock)}</h4>
                            <small className="text-muted">Precio de venta equipos stock</small>
                        </Card.Body>
                    </Card>
                </Col>
                <Col xl={3} lg={6} md={6}>
                    <Card className="shadow-sm border-0 h-100" style={{ borderRadius: '12px', borderLeft: '4px solid #ffc107' }}>
                        <Card.Body>
                            <small className="text-muted d-block mb-1">Total Tasado Canje</small>
                            <h4 className="fw-bold mb-0">{formatoMoneda(totales.totalTasadoCanje)}</h4>
                            <small className="text-muted">{totales.totalCanjeCantidad || 0} equipos canje</small>
                        </Card.Body>
                    </Card>
                </Col>
                <Col xl={3} lg={6} md={6}>
                    <Card className="shadow-sm border-0 h-100" style={{ borderRadius: '12px', borderLeft: '4px solid #6f42c1' }}>
                        <Card.Body>
                            <small className="text-muted d-block mb-1">Venta General</small>
                            <h4 className="fw-bold mb-0" style={{ color: '#6f42c1' }}>{formatoMoneda(totales.totalVentaGeneral)}</h4>
                            <small className="text-muted">Stock + Canje</small>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Filtros */}
            <Card className="shadow-sm border-0 mb-4" style={{ borderRadius: '8px' }}>
                <Card.Body className="p-3">
                    <Row className="g-3 align-items-end">
                        <Col lg={3} md={6}>
                            <InputGroup>
                                <InputGroup.Text style={{ backgroundColor: '#f8f9fa', border: '1px solid #e5e5e5' }}>
                                    <i className="bi bi-search" style={{ color: '#999' }}></i>
                                </InputGroup.Text>
                                <Form.Control placeholder="Buscar por nombre, modelo, IMEI..."
                                    value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
                                    style={{ border: '1px solid #e5e5e5', fontSize: '0.9rem', padding: '10px 12px' }} />
                            </InputGroup>
                        </Col>
                        <Col lg={2} md={6}>
                            <Form.Select value={filtroOrigen} onChange={(e) => setFiltroOrigen(e.target.value)}
                                style={{ border: '1px solid #e5e5e5', borderRadius: '6px', fontSize: '0.9rem', padding: '10px 12px' }}>
                                <option value="todos">Todos los orígenes</option>
                                <option value="stock">Stock</option>
                                <option value="canje">Canje</option>
                            </Form.Select>
                        </Col>
                        <Col lg={2} md={6}>
                            <Form.Select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}
                                style={{ border: '1px solid #e5e5e5', borderRadius: '6px', fontSize: '0.9rem', padding: '10px 12px' }}>
                                <option value="todos">Todos los estados</option>
                                {estadosEquipo.map(e => <option key={e} value={e}>{e.charAt(0).toUpperCase() + e.slice(1)}</option>)}
                            </Form.Select>
                        </Col>
                        <Col lg={2} md={6}>
                            <Form.Select value={filtroDisponible} onChange={(e) => setFiltroDisponible(e.target.value)}
                                style={{ border: '1px solid #e5e5e5', borderRadius: '6px', fontSize: '0.9rem', padding: '10px 12px' }}>
                                <option value="todas">Todos</option>
                                <option value="true">Disponibles</option>
                                <option value="false">Vendidos</option>
                            </Form.Select>
                        </Col>
                        <Col lg={2} md={6}>
                            <Form.Select value={filtroLocalidad} onChange={(e) => setFiltroLocalidad(e.target.value)}
                                style={{ border: '1px solid #e5e5e5', borderRadius: '6px', fontSize: '0.9rem', padding: '10px 12px' }}>
                                <option value="todas">Todas las localidades</option>
                                {localidades.map(loc => <option key={loc} value={loc}>{loc.charAt(0).toUpperCase() + loc.slice(1)}</option>)}
                            </Form.Select>
                        </Col>
                        <Col lg={2} md={6}>
                            <Form.Select value={filtroBloqueo} onChange={(e) => setFiltroBloqueo(e.target.value)}
                                style={{ border: '1px solid #e5e5e5', borderRadius: '6px', fontSize: '0.9rem', padding: '10px 12px' }}>
                                <option value="todos">Todo bloqueo</option>
                                <option value="bloqueados">🔒 Bloqueados</option>
                                <option value="desbloqueados">🔓 Con sistema, desbloqueado</option>
                                <option value="sin-sistema">Sin sistema</option>
                            </Form.Select>
                        </Col>
                        <Col lg={3} md={12} className="d-flex justify-content-end align-items-center gap-2 flex-wrap">
                            <small style={{ color: '#999' }}>{equiposFiltrados.length} equipos</small>
                            <Button onClick={handleBuscar} className="rounded-3" variant="outline-primary" size="sm">
                                <i className="bi bi-search me-1"></i>Buscar
                            </Button>
                            <Button onClick={handleLimpiar} className="rounded-3" variant="outline-secondary" size="sm">
                                <i className="bi bi-eraser me-1"></i>Limpiar
                            </Button>
                            <Button onClick={() => handleCrear('stock')} className="rounded-3" size="sm"
                                style={{ backgroundColor: '#3483FA', borderColor: '#3483FA', fontWeight: '500' }}>
                                <i className="bi bi-plus-circle me-1"></i>Stock
                            </Button>
                            <Button onClick={() => handleCrear('canje')} className="rounded-3" size="sm"
                                style={{ backgroundColor: '#ffc107', borderColor: '#ffc107', fontWeight: '500', color: '#1a1a1a' }}>
                                <i className="bi bi-arrow-repeat me-1"></i>Canje
                            </Button>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            {/* Tabla */}
            {equiposFiltrados.length === 0 ? (
                <div className="text-center py-5">
                    <i className="bi bi-inbox" style={{ fontSize: '3rem', color: '#ccc' }}></i>
                    <p className="text-muted mt-3">No hay equipos con los filtros aplicados</p>
                </div>
            ) : (
                <Card className="shadow-sm border-0" style={{ borderRadius: '8px' }}>
                    <Card.Body className="p-0">
                        <div className="table-responsive">
                            <Table hover className="align-middle mb-0" style={{ fontSize: '0.85rem' }}>
                                <thead className="bg-light">
                                    <tr>
                                        <th style={{ color: '#666', fontSize: '0.8rem', fontWeight: '600' }}>Origen</th>
                                        <th style={{ color: '#666', fontSize: '0.8rem', fontWeight: '600' }}>Equipo</th>
                                        <th style={{ color: '#666', fontSize: '0.8rem', fontWeight: '600' }}>Capacidad</th>
                                        <th style={{ color: '#666', fontSize: '0.8rem', fontWeight: '600' }}>IMEI / Serie</th>
                                        <th style={{ color: '#666', fontSize: '0.8rem', fontWeight: '600' }}>Estado</th>
                                        <th style={{ color: '#666', fontSize: '0.8rem', fontWeight: '600' }}>Bloqueo</th>
                                        <th style={{ color: '#666', fontSize: '0.8rem', fontWeight: '600' }}>Valor</th>
                                        <th style={{ color: '#666', fontSize: '0.8rem', fontWeight: '600' }}>Referencias</th>
                                        <th style={{ color: '#666', fontSize: '0.8rem', fontWeight: '600' }}>Disponible</th>
                                        <th style={{ color: '#666', fontSize: '0.8rem', fontWeight: '600' }}>Ingreso</th>
                                        <th style={{ color: '#666', fontSize: '0.8rem', fontWeight: '600' }}>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {equiposFiltrados.map(eq => (
                                        <tr key={eq._id} style={{ borderBottom: '1px solid #f5f5f5', opacity: eq.disponible ? 1 : 0.6 }}>
                                            <td>{badgeOrigen(eq.origen)}</td>
                                            <td>
                                                <div style={{ fontWeight: '500', color: '#333' }}>{eq.nombre}</div>
                                                <small style={{ color: '#999' }}>{eq.modelo || '-'} · {eq.color || '-'}</small>
                                                {eq.ios && (
                                                    <small style={{ color: '#999', display: 'block' }}>
                                                        <i className="bi bi-apple me-1"></i>iOS {eq.ios}
                                                    </small>
                                                )}
                                            </td>
                                            <td><Badge bg="light" text="dark" className="border">{eq.capacidad || '-'}</Badge></td>
                                            <td style={{ color: '#666', fontSize: '0.85rem' }}>
                                                <div><small className="text-muted">IMEI:</small> {eq.imei || '-'}</div>
                                                {eq.serie && <div><small className="text-muted">Serie:</small> {eq.serie}</div>}
                                            </td>
                                            <td>{badgeEstado(eq.estado)}</td>
                                            <td>{badgeBloqueo(eq.bloqueo)}</td>
                                            <td style={{ color: '#666' }}>
                                                {eq.origen === 'stock' ? (
                                                    <>
                                                        <div><small className="text-muted">Compra:</small> {formatoMoneda(eq.precioCompra)}</div>
                                                        <div><small className="text-muted">Venta:</small> <strong style={{ color: '#198754' }}>{formatoMoneda(eq.precioVenta)}</strong></div>
                                                    </>
                                                ) : (
                                                    <div><small className="text-muted">Tasado:</small> <strong>{formatoMoneda(eq.valorTasado)}</strong></div>
                                                )}
                                            </td>
                                            <td>
                                                <div className="d-flex flex-column gap-1">
                                                    {eq.ventaOrigen && (
                                                        <Button variant="outline-info" size="sm" className="rounded-3 text-start w-100"
                                                            onClick={() => handleVerDetalle(eq, 'ventaOrigen')}
                                                            style={{ fontSize: '0.75rem', padding: '4px 8px' }}>
                                                            <i className="bi bi-arrow-left-circle me-1"></i>
                                                            Vino de: {eq.ventaOrigen?.cliente?.nombre}
                                                        </Button>
                                                    )}
                                                    {eq.ventaAsociada && (
                                                        <Button variant="outline-success" size="sm" className="rounded-3 text-start w-100"
                                                            onClick={() => handleVerDetalle(eq, 'ventaAsociada')}
                                                            style={{ fontSize: '0.75rem', padding: '4px 8px' }}>
                                                            <i className="bi bi-receipt me-1"></i>
                                                            Vendido a: {eq.ventaAsociada?.cliente?.nombre}
                                                        </Button>
                                                    )}
                                                    {!eq.ventaOrigen && !eq.ventaAsociada && <span className="text-muted">-</span>}
                                                </div>
                                            </td>
                                            <td><Badge bg={eq.disponible ? 'success' : 'secondary'}>{eq.disponible ? 'Sí' : 'No'}</Badge></td>
                                            <td style={{ color: '#666', fontSize: '0.85rem' }}>{formatoFecha(eq.fechaIngreso)}</td>
                                            <td onClick={(e) => e.stopPropagation()}>
                                                <div className="d-flex gap-1">
                                                    <Button variant="outline-primary" size="sm" className="rounded-3"
                                                        onClick={() => handleEditar(eq)} title="Editar">
                                                        <i className="bi bi-pencil"></i>
                                                    </Button>
                                                    {eq.notas && eq.notas.length > 0 && (
                                                        <Button variant="outline-info" size="sm" className="rounded-3"
                                                            onClick={() => handleVerNotas(eq)} title={`Ver notas (${eq.notas.length})`}>
                                                            <i className="bi bi-chat-left-text"></i>
                                                            {eq.notas.length > 1 && <span className="ms-1">{eq.notas.length}</span>}
                                                        </Button>
                                                    )}
                                                    <Button variant="outline-danger" size="sm" className="rounded-3"
                                                        onClick={() => { setEquipoEliminar(eq); setShowDelete(true); }} title="Eliminar">
                                                        <i className="bi bi-trash3"></i>
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </div>
                    </Card.Body>
                </Card>
            )}

            {hayMas && (
                <div className="text-center mt-3">
                    <Button onClick={handleCargarMas} variant="outline-primary" className="rounded-3 px-4" disabled={cargandoMas}>
                        {cargandoMas ? <><Spinner size="sm" className="me-2" />Cargando...</> : <><i className="bi bi-arrow-down me-2"></i>Cargar más ({restantes} restantes)</>}
                    </Button>
                </div>
            )}

            {/* MODAL CREAR/EDITAR */}
            <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" centered className="equipo-modal">
                <Modal.Header closeButton className="border-0 pb-0">
                    <Modal.Title className="fw-bold" style={{ color: '#1a1a1a' }}>
                        <i className={`bi ${equipoEditar ? 'bi-pencil' : tipoEquipo === 'canje' ? 'bi-arrow-repeat' : 'bi-plus-circle'} me-2`}
                            style={{ color: tipoEquipo === 'canje' ? '#ffc107' : '#3483FA' }}></i>
                        {equipoEditar ? 'Editar Equipo' : tipoEquipo === 'canje' ? 'Nuevo Equipo de Canje' : 'Nuevo Equipo de Stock'}
                    </Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleGuardar}>
                    <Modal.Body className="pt-3">
                        {/* 👇 AVISO SI ESTÁ VENDIDO */}
                        {formData.esVendido && (
                            <Alert variant="warning" className="mb-3 border-0" style={{ borderRadius: '8px', fontSize: '0.85rem' }}>
                                <i className="bi bi-lock me-2"></i>
                                <strong>Equipo vendido.</strong> Solo podés editar <strong>estado</strong> y <strong>bloqueo</strong>.
                                El resto de los campos están bloqueados.
                            </Alert>
                        )}

                        {/* DATOS DEL EQUIPO */}
                        <div className="border rounded-3 p-3 mb-4" style={{ backgroundColor: '#f8f9fa' }}>
                            <h6 className="fw-bold text-secondary mb-3" style={{ fontSize: '0.85rem' }}>
                                <i className="bi bi-phone me-2"></i>Datos del Equipo
                            </h6>
                            <Row className="g-3">
                                <Col md={6}>
                                    <Form.Label className="small fw-semibold text-secondary">Nombre <span className="text-danger">*</span></Form.Label>
                                    <Form.Control name="nombre" value={formData.nombre} onChange={handleChange}
                                        className="rounded-3" placeholder="Ej: iPhone 13" disabled={saving || formData.esVendido} />
                                </Col>
                                <Col md={6}>
                                    <Form.Label className="small fw-semibold text-secondary">Modelo</Form.Label>
                                    <Form.Control name="modelo" value={formData.modelo} onChange={handleChange}
                                        className="rounded-3" placeholder="Ej: 13 pro max" disabled={saving || formData.esVendido} />
                                </Col>
                                <Col md={4}>
                                    <Form.Label className="small fw-semibold text-secondary">Capacidad</Form.Label>
                                    <Form.Control name="capacidad" value={formData.capacidad} onChange={handleChange}
                                        className="rounded-3" placeholder="Ej: 128GB" disabled={saving || formData.esVendido} />
                                </Col>
                                <Col md={4}>
                                    <Form.Label className="small fw-semibold text-secondary">IMEI</Form.Label>
                                    <Form.Control name="imei" value={formData.imei} onChange={handleChange}
                                        className="rounded-3" placeholder="15 dígitos" disabled={saving || formData.esVendido} maxLength={15} />
                                </Col>
                                <Col md={4}>
                                    <Form.Label className="small fw-semibold text-secondary">Color</Form.Label>
                                    <Form.Control name="color" value={formData.color} onChange={handleChange}
                                        className="rounded-3" placeholder="Ej: Negro" disabled={saving || formData.esVendido} />
                                </Col>
                                <Col md={4}>
                                    <Form.Label className="small fw-semibold text-secondary">Batería</Form.Label>
                                    <Form.Control name="bateria" value={formData.bateria} onChange={handleChange}
                                        className="rounded-3" placeholder="Ej: 85%" disabled={saving || formData.esVendido} />
                                </Col>
                                <Col md={4}>
                                    <Form.Label className="small fw-semibold text-secondary"><i className="bi bi-upc me-1"></i>Serie</Form.Label>
                                    <Form.Control name="serie" value={formData.serie} onChange={handleChange}
                                        className="rounded-3" placeholder="Ej: F2LXXXXX" disabled={saving || formData.esVendido} />
                                </Col>
                                <Col md={4}>
                                    <Form.Label className="small fw-semibold text-secondary"><i className="bi bi-apple me-1"></i>iOS</Form.Label>
                                    <Form.Control name="ios" value={formData.ios} onChange={handleChange}
                                        className="rounded-3" placeholder="Ej: 17.5" disabled={saving || formData.esVendido} />
                                </Col>
                                <Col md={6}>
                                    <Form.Label className="small fw-semibold text-secondary"><i className="bi bi-geo-alt me-1"></i>Localidad</Form.Label>
                                    <Form.Select name="localidad" value={formData.localidad} onChange={handleChange}
                                        className="rounded-3" disabled={saving || formData.esVendido}>
                                        <option value="">Seleccionar localidad</option>
                                        {localidades.map(loc => <option key={loc} value={loc}>{loc.charAt(0).toUpperCase() + loc.slice(1)}</option>)}
                                    </Form.Select>
                                </Col>
                            </Row>
                        </div>

                        {/* ACCESORIOS */}
                        <div className="border rounded-3 p-3 mb-4" style={{ backgroundColor: '#f8f9fa' }}>
                            <h6 className="fw-bold text-secondary mb-3" style={{ fontSize: '0.85rem' }}>
                                <i className="bi bi-bag me-2"></i>Accesorios Incluidos
                                <Badge bg="secondary" className="ms-2" style={{ fontSize: '0.65rem' }}>
                                    {formData.accesorios.length}
                                </Badge>
                            </h6>
                            {!formData.esVendido && (
                                <>
                                    <Row className="g-2 mb-2">
                                        <Col md={8}>
                                            <InputGroup>
                                                <Form.Control type="text" value={nuevoAccesorio}
                                                    onChange={(e) => setNuevoAccesorio(e.target.value)}
                                                    onKeyPress={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAgregarAccesorio(); } }}
                                                    placeholder="Ej: Cargador original..." disabled={saving} />
                                                <Button variant="outline-primary" onClick={handleAgregarAccesorio}
                                                    disabled={saving || !nuevoAccesorio.trim()}>
                                                    <i className="bi bi-plus-lg me-1"></i>Agregar
                                                </Button>
                                            </InputGroup>
                                        </Col>
                                    </Row>
                                    <div className="mb-2">
                                        <small className="text-muted d-block mb-1" style={{ fontSize: '0.75rem' }}>
                                            <i className="bi bi-lightning me-1"></i>Sugerencias:
                                        </small>
                                        <div className="d-flex flex-wrap gap-1">
                                            {accesoriosSugeridos.filter(acc => !formData.accesorios.includes(acc)).map(acc => (
                                                <Badge key={acc} bg="light" text="dark" className="border"
                                                    style={{ cursor: 'pointer', fontSize: '0.75rem' }}
                                                    onClick={() => !saving && handleAgregarAccesorioSugerido(acc)}>
                                                    <i className="bi bi-plus-circle me-1"></i>{acc}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}
                            {formData.accesorios.length > 0 && (
                                <div className="mt-2">
                                    {formData.accesorios.map((acc, idx) => (
                                        <div key={idx} className="d-flex justify-content-between align-items-center p-2 mb-1 bg-white rounded-3 border">
                                            <span style={{ fontSize: '0.85rem' }}>
                                                <i className="bi bi-check-circle text-success me-2"></i>{acc}
                                            </span>
                                            {!formData.esVendido && (
                                                <Button variant="link" className="p-0" style={{ color: '#dc3545' }}
                                                    onClick={() => handleEliminarAccesorio(idx)} disabled={saving}>
                                                    <i className="bi bi-trash3"></i>
                                                </Button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* BLOQUEO (SIEMPRE EDITABLE) */}
                        <div className="border rounded-3 p-3 mb-4" style={{ backgroundColor: formData.bloqueo.estaBloqueado ? '#fde8e8' : '#f8f9fa', transition: 'background 0.3s' }}>
                            <h6 className="fw-bold text-secondary mb-3" style={{ fontSize: '0.85rem' }}>
                                <i className="bi bi-shield-lock me-2"></i>Sistema de Bloqueo
                                {formData.bloqueo.estaBloqueado && (
                                    <Badge bg="danger" className="ms-2" style={{ fontSize: '0.65rem' }}>
                                        <i className="bi bi-lock-fill me-1"></i>BLOQUEADO
                                    </Badge>
                                )}
                            </h6>
                            <Row className="g-3">
                                <Col md={6}>
                                    <Form.Check type="switch" id="toggle-tiene-sistema"
                                        label={<span className="small fw-semibold">¿Tiene sistema de bloqueo?</span>}
                                        checked={formData.bloqueo.tieneSistema}
                                        onChange={(e) => handleToggleTieneSistema(e.target.checked)}
                                        disabled={saving} />
                                    <small className="text-muted d-block mt-1" style={{ fontSize: '0.75rem' }}>
                                        iCloud, MDM, Google, Samsung, etc.
                                    </small>
                                </Col>
                                <Col md={6}>
                                    <Form.Check type="switch" id="toggle-esta-bloqueado"
                                        label={<span className="small fw-semibold">¿Está bloqueado ahora?</span>}
                                        checked={formData.bloqueo.estaBloqueado}
                                        onChange={(e) => handleToggleEstaBloqueado(e.target.checked)}
                                        disabled={saving} />
                                    <small className="text-muted d-block mt-1" style={{ fontSize: '0.75rem' }}>
                                        Al activarlo se fuerza "tiene sistema" ✅
                                    </small>
                                </Col>
                                {formData.bloqueo.tieneSistema && (
                                    <Col md={12}>
                                        <Form.Label className="small fw-semibold text-secondary">Tipo de bloqueo</Form.Label>
                                        <div className="d-flex flex-wrap gap-2">
                                            {tiposBloqueo.map(t => (
                                                <Button key={t.value} type="button" size="sm"
                                                    variant={formData.bloqueo.tipo === t.value ? 'danger' : 'outline-secondary'}
                                                    onClick={() => handleTipoBloqueo(t.value)}
                                                    disabled={saving} className="rounded-3" style={{ fontSize: '0.8rem' }}>
                                                    <i className={`bi ${t.icon} me-1`}></i>{t.label}
                                                </Button>
                                            ))}
                                        </div>
                                    </Col>
                                )}
                            </Row>
                            {formData.bloqueo.estaBloqueado && (
                                <Alert variant="danger" className="mt-3 mb-0 py-2" style={{ fontSize: '0.8rem', borderRadius: '8px' }}>
                                    <i className="bi bi-exclamation-triangle me-1"></i>
                                    Este equipo quedará <strong>bloqueado</strong> al guardar.
                                </Alert>
                            )}
                        </div>

                        {/* ESTADO Y PRECIOS */}
                        <div className="border rounded-3 p-3 mb-4" style={{ backgroundColor: '#f8f9fa' }}>
                            <h6 className="fw-bold text-secondary mb-3" style={{ fontSize: '0.85rem' }}>
                                <i className="bi bi-tag me-2"></i>Estado y {tipoEquipo === 'canje' ? 'Valor Tasado' : 'Precios'}
                            </h6>
                            <Row className="g-3">
                                <Col md={4}>
                                    <Form.Label className="small fw-semibold text-secondary">Estado</Form.Label>
                                    <Form.Select name="estado" value={formData.estado} onChange={handleChange}
                                        className="rounded-3" disabled={saving}>
                                        {estadosEquipo.map(e => <option key={e} value={e}>{e.charAt(0).toUpperCase() + e.slice(1)}</option>)}
                                    </Form.Select>
                                </Col>
                                {tipoEquipo === 'stock' ? (
                                    <>
                                        <Col md={4}>
                                            <Form.Label className="small fw-semibold text-secondary">Precio Compra ($)</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text style={{ backgroundColor: '#fff' }}>$</InputGroup.Text>
                                                <Form.Control type="number" name="precioCompra" value={formData.precioCompra}
                                                    onChange={handleChange} disabled={saving || formData.esVendido} min={0} step={100} />
                                            </InputGroup>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Label className="small fw-semibold text-secondary">Precio Venta ($) <span className="text-danger">*</span></Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text style={{ backgroundColor: '#fff' }}>$</InputGroup.Text>
                                                <Form.Control type="number" name="precioVenta" value={formData.precioVenta}
                                                    onChange={handleChange} disabled={saving || formData.esVendido} min={0} step={100} />
                                            </InputGroup>
                                        </Col>
                                    </>
                                ) : (
                                    <Col md={4}>
                                        <Form.Label className="small fw-semibold text-secondary">Valor Tasado ($) <span className="text-danger">*</span></Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text style={{ backgroundColor: '#fff' }}>$</InputGroup.Text>
                                            <Form.Control type="number" name="valorTasado" value={formData.valorTasado}
                                                onChange={handleChange} disabled={saving || formData.esVendido} min={0} step={100} />
                                        </InputGroup>
                                    </Col>
                                )}
                                {equipoEditar && !formData.esVendido && (
                                    <Col md={4}>
                                        <Form.Label className="small fw-semibold text-secondary">Disponibilidad</Form.Label>
                                        <Form.Select name="disponible" value={formData.disponible}
                                            onChange={(e) => setFormData(prev => ({ ...prev, disponible: e.target.value === 'true' }))}
                                            className="rounded-3" disabled={saving}>
                                            <option value="true">Disponible</option>
                                            <option value="false">Vendido</option>
                                        </Form.Select>
                                    </Col>
                                )}
                            </Row>
                        </div>

                        {/* PROVEEDOR */}
                        {tipoEquipo === 'stock' && (
                            <div className="border rounded-3 p-3 mb-3" style={{ backgroundColor: '#f8f9fa' }}>
                                <h6 className="fw-bold text-secondary mb-3" style={{ fontSize: '0.85rem' }}>
                                    <i className="bi bi-truck me-2"></i>Proveedor
                                    <Badge bg="secondary" className="ms-1" style={{ fontSize: '0.65rem' }}>Opcional</Badge>
                                </h6>
                                <Row className="g-3">
                                    <Col md={6}>
                                        <Form.Label className="small fw-semibold text-secondary">Nombre</Form.Label>
                                        <Form.Control name="proveedor.nombre" value={formData.proveedor.nombre}
                                            onChange={handleChange} className="rounded-3"
                                            placeholder="Nombre del proveedor" disabled={saving || formData.esVendido} />
                                    </Col>
                                    <Col md={6}>
                                        <Form.Label className="small fw-semibold text-secondary">Teléfono</Form.Label>
                                        <Form.Control name="proveedor.telefono" value={formData.proveedor.telefono}
                                            onChange={handleChange} className="rounded-3"
                                            placeholder="Teléfono del proveedor" disabled={saving || formData.esVendido} />
                                    </Col>
                                </Row>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-0 pt-0">
                        <Button variant="secondary" onClick={() => setShowModal(false)} className="rounded-3" disabled={saving}>
                            Cancelar
                        </Button>
                        <Button variant="primary" type="submit" className="rounded-3 px-4"
                            style={{
                                backgroundColor: tipoEquipo === 'canje' ? '#ffc107' : '#3483FA',
                                borderColor: tipoEquipo === 'canje' ? '#ffc107' : '#3483FA',
                                color: tipoEquipo === 'canje' ? '#1a1a1a' : '#fff',
                                fontWeight: '500'
                            }} disabled={saving}>
                            {saving ? <><Spinner size="sm" className="me-2" />Guardando...</> : <><i className="bi bi-check-circle me-2"></i>Guardar Equipo</>}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* MODAL ELIMINAR */}
            <Modal show={showDelete} onHide={() => setShowDelete(false)} size="sm" centered>
                <Modal.Header closeButton className="border-0 pb-0">
                    <Modal.Title className="fw-bold" style={{ color: '#1a1a1a' }}>
                        <i className="bi bi-exclamation-triangle me-2" style={{ color: '#dc3545' }}></i>Eliminar Equipo
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p style={{ color: '#333' }}>¿Estás seguro de eliminar <strong>{equipoEliminar?.nombre}</strong>?</p>
                    <p className="text-muted small">Esta acción no se puede deshacer.</p>
                </Modal.Body>
                <Modal.Footer className="border-0 pt-0">
                    <Button variant="secondary" onClick={() => setShowDelete(false)} className="rounded-3" disabled={saving}>Cancelar</Button>
                    <Button variant="danger" onClick={handleEliminar} className="rounded-3" disabled={saving}>
                        {saving ? <Spinner size="sm" /> : 'Eliminar'}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* MODAL DETALLE */}
            <Modal show={showDetalleModal} onHide={() => setShowDetalleModal(false)} size="lg" centered>
                <Modal.Header closeButton className="border-0 pb-0">
                    <Modal.Title className="fw-bold" style={{ color: '#1a1a1a' }}>
                        <i className={`bi ${tipoDetalle === 'ventaAsociada' ? 'bi-receipt' : 'bi-arrow-left-circle'} me-2`}
                            style={{ color: tipoDetalle === 'ventaAsociada' ? '#198754' : '#0dcaf0' }}></i>
                        {tipoDetalle === 'ventaAsociada' ? 'Venta Asociada' : 'Venta de Origen'}
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {equipoContexto && (
                        <Alert variant="light" className="border mb-3" style={{ borderRadius: '8px', fontSize: '0.85rem' }}>
                            <strong>Equipo:</strong> {equipoContexto.nombre} {equipoContexto.modelo} ·
                            <Badge bg={equipoContexto.origen === 'canje' ? 'warning' : 'primary'} text={equipoContexto.origen === 'canje' ? 'dark' : 'white'} className="ms-2">
                                {equipoContexto.origen}
                            </Badge>
                        </Alert>
                    )}
                    {detalleData ? (
                        <div>
                            <div className="border rounded-3 p-3 mb-3" style={{ backgroundColor: '#f8f9fa' }}>
                                <h6 className="fw-bold text-secondary mb-3" style={{ fontSize: '0.85rem' }}>
                                    <i className="bi bi-person me-2"></i>Cliente y Venta
                                </h6>
                                <Row className="g-3">
                                    <Col md={6}>
                                        <small className="text-muted d-block">Cliente</small>
                                        <strong style={{ color: '#333' }}>{detalleData.cliente?.nombre} {detalleData.cliente?.apellido}</strong>
                                        <div><small className="text-muted">DNI: {detalleData.cliente?.dni || 'N/A'}</small></div>
                                    </Col>
                                    <Col md={6}>
                                        <small className="text-muted d-block">Tipo de Venta</small>
                                        <Badge bg="primary">{detalleData.tipoVenta || 'N/A'}</Badge>
                                    </Col>
                                    <Col md={4}>
                                        <small className="text-muted d-block">Fecha</small>
                                        <span style={{ color: '#333' }}>{formatoFecha(detalleData.fechaRealizada)}</span>
                                    </Col>
                                    <Col md={4}>
                                        <small className="text-muted d-block">Localidad</small>
                                        <span style={{ color: '#333' }}>{detalleData.localidad || 'N/A'}</span>
                                    </Col>
                                    <Col md={4}>
                                        <small className="text-muted d-block">Vendedor</small>
                                        <span style={{ color: '#333' }}>{detalleData.vendedor || 'N/A'}</span>
                                    </Col>
                                </Row>
                            </div>
                            <div className="border rounded-3 p-3 mb-3" style={{ backgroundColor: '#f8f9fa' }}>
                                <h6 className="fw-bold text-secondary mb-3" style={{ fontSize: '0.85rem' }}>
                                    <i className="bi bi-phone me-2"></i>Producto Entregado
                                </h6>
                                <Row className="g-3">
                                    <Col md={4}><small className="text-muted d-block">Nombre</small><strong>{detalleData.producto?.nombre || 'N/A'}</strong></Col>
                                    <Col md={4}><small className="text-muted d-block">Modelo</small><span>{detalleData.producto?.modelo || 'N/A'}</span></Col>
                                    <Col md={4}><small className="text-muted d-block">IMEI</small><span>{detalleData.producto?.imei || 'N/A'}</span></Col>
                                    <Col md={4}><small className="text-muted d-block">Estado</small><Badge bg="secondary">{detalleData.producto?.estado || 'N/A'}</Badge></Col>
                                    <Col md={4}><small className="text-muted d-block">Valor</small><strong style={{ color: '#198754' }}>{formatoMoneda(detalleData.producto?.valor)}</strong></Col>
                                    <Col md={4}><small className="text-muted d-block">Batería</small><span>{detalleData.producto?.bateria || 'N/A'}</span></Col>
                                </Row>
                            </div>
                            <div className="border rounded-3 p-3 mb-3" style={{ backgroundColor: '#f8f9fa' }}>
                                <h6 className="fw-bold text-secondary mb-3" style={{ fontSize: '0.85rem' }}>
                                    <i className="bi bi-cash me-2"></i>Montos
                                </h6>
                                <Row className="g-3">
                                    <Col md={3}><small className="text-muted d-block">Monto Total</small><strong style={{ color: '#198754' }}>{formatoMoneda(detalleData.montoTotal)}</strong></Col>
                                    <Col md={3}><small className="text-muted d-block">Monto Pagado</small><span>{formatoMoneda(detalleData.montoPagado)}</span></Col>
                                    <Col md={3}><small className="text-muted d-block">Saldo</small><span style={{ color: '#dc3545' }}>{formatoMoneda((detalleData.montoTotal || 0) - (detalleData.montoPagado || 0))}</span></Col>
                                    <Col md={3}><small className="text-muted d-block">Conducta</small>{badgeConducta(detalleData.conducta_pago)}</Col>
                                </Row>
                            </div>
                            {detalleData.pagos && detalleData.pagos.length > 0 && (
                                <div className="border rounded-3 p-3 mb-3" style={{ backgroundColor: '#f8f9fa' }}>
                                    <h6 className="fw-bold text-secondary mb-3" style={{ fontSize: '0.85rem' }}>
                                        <i className="bi bi-credit-card me-2"></i>Pagos
                                    </h6>
                                    {detalleData.pagos.map((pago, idx) => (
                                        <div key={idx} className="d-flex justify-content-between py-1" style={{ borderBottom: '1px solid #e5e5e5' }}>
                                            <span><Badge bg="light" text="dark" className="me-2">{pago.metodo}</Badge>{formatoFecha(pago.fecha)}</span>
                                            <strong style={{ color: '#198754' }}>{formatoMoneda(pago.monto)}</strong>
                                        </div>
                                    ))}
                                </div>
                            )}
                            {detalleData.cuotas && detalleData.cuotas.length > 0 && (
                                <div className="border rounded-3 p-3" style={{ backgroundColor: '#f8f9fa' }}>
                                    <h6 className="fw-bold text-secondary mb-3" style={{ fontSize: '0.85rem' }}>
                                        <i className="bi bi-calendar3 me-2"></i>Cuotas
                                    </h6>
                                    <Table size="sm" className="mb-0" style={{ fontSize: '0.8rem' }}>
                                        <thead><tr><th>#</th><th>Monto</th><th>Pagado</th><th>Estado</th><th>Fecha</th></tr></thead>
                                        <tbody>
                                            {detalleData.cuotas.map((cuota, idx) => (
                                                <tr key={idx}>
                                                    <td>{cuota.numeroCuota || idx + 1}</td>
                                                    <td>{formatoMoneda(cuota.montoCuota)}</td>
                                                    <td>{formatoMoneda(cuota.montoPagado)}</td>
                                                    <td>
                                                        <Badge bg={cuota.estado_cuota === 'pagada' ? 'success' : cuota.estado_cuota === 'pago parcial' ? 'warning' : cuota.estado_cuota === 'no pagada' ? 'danger' : 'secondary'}>
                                                            {cuota.estado_cuota || 'pendiente'}
                                                        </Badge>
                                                    </td>
                                                    <td>{formatoFecha(cuota.fechaCobrada)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </div>
                            )}
                        </div>
                    ) : <p className="text-muted">No hay información disponible</p>}
                </Modal.Body>
                <Modal.Footer className="border-0 pt-0">
                    <Button variant="secondary" onClick={() => setShowDetalleModal(false)} className="rounded-3">Cerrar</Button>
                </Modal.Footer>
            </Modal>

            {/* MODAL NOTAS */}
            <Modal show={showNotasModal} onHide={() => setShowNotasModal(false)} size="lg" centered>
                <Modal.Header closeButton className="border-0 pb-0">
                    <Modal.Title className="fw-bold" style={{ color: '#1a1a1a' }}>
                        <i className="bi bi-chat-left-text me-2" style={{ color: '#3483FA' }}></i>Notas del Equipo
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {equipoNotas && (
                        <>
                            <div className="mb-4">
                                <div className="fw-bold" style={{ fontSize: '1.1rem' }}>{equipoNotas.nombre} {equipoNotas.modelo}</div>
                                <div className="d-flex gap-2 mt-1">
                                    <Badge bg={equipoNotas.origen === 'canje' ? 'warning' : 'primary'} text={equipoNotas.origen === 'canje' ? 'dark' : 'white'}>
                                        {equipoNotas.origen}
                                    </Badge>
                                    <Badge bg="light" text="dark" className="border">
                                        <i className="bi bi-chat-left-text me-1"></i>{equipoNotas.notas?.length || 0} notas
                                    </Badge>
                                </div>
                            </div>
                            {equipoNotas.notas && equipoNotas.notas.length > 0 ? (
                                <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                    {equipoNotas.notas.map((nota, idx) => (
                                        <div key={idx} className="border rounded-3 p-3 mb-2"
                                            style={{
                                                backgroundColor: nota.tipo === 'importante' ? '#fde8e8' : nota.tipo === 'mantenimiento' ? '#fff3cd' : nota.tipo === 'reparacion' ? '#e3f2fd' : '#f8f9fa'
                                            }}>
                                            <div className="d-flex justify-content-between align-items-center mb-2">
                                                {badgeTipoNota(nota.tipo)}
                                                <small className="text-muted"><i className="bi bi-calendar me-1"></i>{nota.fechaFormateada || formatoFecha(nota.fecha)}</small>
                                            </div>
                                            <p className="mb-1" style={{ color: '#333', fontSize: '0.9rem' }}>{nota.texto}</p>
                                            <small className="text-muted"><i className="bi bi-person me-1"></i>{nota.usuario?.nombre || 'Sistema'}</small>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-4">
                                    <i className="bi bi-chat-square-text" style={{ fontSize: '3rem', color: '#ccc' }}></i>
                                    <p className="text-muted mt-2">No hay notas para este equipo</p>
                                </div>
                            )}
                        </>
                    )}
                </Modal.Body>
                <Modal.Footer className="border-0 pt-0">
                    <Button variant="secondary" onClick={() => setShowNotasModal(false)} className="rounded-3">Cerrar</Button>
                </Modal.Footer>
            </Modal>

            <style>{`
        @keyframes fadeIn { 
          from { opacity: 0; transform: translateY(-10px); } 
          to { opacity: 1; transform: translateY(0); } 
        }
        .equipo-modal .modal-dialog { max-width: 800px; }
        .equipo-modal .modal-content { border-radius: 16px; overflow: hidden; }
        .equipo-modal .modal-body { padding: 1.5rem; max-height: 75vh; overflow-y: auto; }
        .equipo-modal .modal-body::-webkit-scrollbar { width: 6px; }
        .equipo-modal .modal-body::-webkit-scrollbar-track { background: #f1f1f1; border-radius: 3px; }
        .equipo-modal .modal-body::-webkit-scrollbar-thumb { background: #c1c1c1; border-radius: 3px; }
        @media (max-width: 768px) { 
          .equipo-modal .modal-dialog { max-width: 100%; margin: 1rem; } 
        }
      `}</style>
        </Container>
    );
};