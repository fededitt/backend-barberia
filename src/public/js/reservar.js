// Asistente de reserva: servicio -> barbero -> fecha -> horario -> datos -> confirmación.
// Los servicios y barberos llegan renderizados desde el servidor (Handlebars);
// los horarios y la reserva se piden a la API.
(() => {
    const $ = (selector) => document.querySelector(selector);

    const contenedor = $("#turnos-contenedor");
    const diasTrabajo = contenedor.dataset.workingDays.split(",").map(Number);

    const pasos = [
        "paso-servicio",
        "paso-barbero",
        "paso-fecha",
        "paso-horario",
        "paso-datos",
        "paso-confirmacion",
        "reserva-confirmada",
    ].map((id) => document.getElementById(id));

    const progresoPasos = document.querySelectorAll(".turnos-progreso .paso");
    const progresoLineas = document.querySelectorAll(".turnos-progreso .linea");

    const btnServicio = $("#btn-servicio");
    const continuarBarbero = $("#continuar-barbero");
    const continuarFecha = $("#continuar-fecha");
    const continuarHorario = $("#continuar-horario");
    const horariosContainer = $("#horarios-container");
    const horariosAviso = $("#horarios-aviso");
    const reservaError = $("#reserva-error");
    const btnConfirmar = $("#confirmar-reserva");

    const estado = {
        servicio: null, // { id, nombre, duracion, precio }
        barbero: null, // { id, nombre }
        fecha: null, // { iso: "YYYY-MM-DD", texto: "05/12/2026" }
        horario: null, // "16:30"
        mesCalendario: new Date(),
    };

    const dinero = (valor) => `$${Number(valor).toLocaleString("es-AR")}`;

    function mostrarPaso(id, progreso) {
        pasos.forEach((paso) => {
            paso.style.display = paso.id === id ? "block" : "none";
        });

        if (progreso !== undefined) {
            progresoPasos.forEach((paso, index) => {
                paso.classList.toggle("completado", index < progreso);
                paso.classList.toggle("activo", index === progreso);
            });
            progresoLineas.forEach((linea, index) => {
                linea.classList.toggle("completada", index < progreso);
            });
        }
    }

    function mostrarAviso(elemento, texto) {
        elemento.textContent = texto || "";
        elemento.hidden = !texto;
    }

    function marcarSeleccion(contenedorCards, selector, card) {
        contenedorCards.querySelectorAll(selector).forEach((el) => el.classList.remove("seleccionado"));
        card.classList.add("seleccionado");
    }

    /* ---------- Paso 1: servicio ---------- */

    $("#servicios-container").addEventListener("click", (event) => {
        const card = event.target.closest(".servicio-turno-card");
        if (!card) return;

        estado.servicio = {
            id: card.dataset.id,
            nombre: card.dataset.name,
            duracion: Number(card.dataset.duration),
            precio: Number(card.dataset.price),
        };
        estado.horario = null;

        marcarSeleccion($("#servicios-container"), ".servicio-turno-card", card);
        btnServicio.disabled = false;
    });

    btnServicio.addEventListener("click", () => {
        if (estado.servicio) mostrarPaso("paso-barbero", 1);
    });

    /* ---------- Paso 2: barbero ---------- */

    $("#barberos-container").addEventListener("click", (event) => {
        const card = event.target.closest(".barbero-card");
        if (!card) return;

        estado.barbero = { id: card.dataset.id, nombre: card.dataset.name };
        estado.horario = null;

        marcarSeleccion($("#barberos-container"), ".barbero-card", card);
        continuarBarbero.disabled = false;
    });

    $("#volver-servicio").addEventListener("click", () => mostrarPaso("paso-servicio", 0));

    continuarBarbero.addEventListener("click", () => {
        if (estado.barbero) mostrarPaso("paso-fecha", 2);
    });

    /* ---------- Paso 3: fecha ---------- */

    const aISO = (fecha) => {
        const mes = String(fecha.getMonth() + 1).padStart(2, "0");
        const dia = String(fecha.getDate()).padStart(2, "0");
        return `${fecha.getFullYear()}-${mes}-${dia}`;
    };

    function mostrarCalendario() {
        const calendarioDias = $("#calendario-dias");
        calendarioDias.innerHTML = "";

        const anio = estado.mesCalendario.getFullYear();
        const mes = estado.mesCalendario.getMonth();

        $("#mes-actual").textContent = estado.mesCalendario.toLocaleDateString("es-AR", {
            month: "long",
            year: "numeric",
        });

        // La semana empieza el lunes
        const primerDiaSemana = (new Date(anio, mes, 1).getDay() + 6) % 7;
        const diasDelMes = new Date(anio, mes + 1, 0).getDate();

        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);

        for (let i = 0; i < primerDiaSemana; i++) {
            const espacio = document.createElement("div");
            espacio.classList.add("dia-vacio");
            calendarioDias.appendChild(espacio);
        }

        for (let dia = 1; dia <= diasDelMes; dia++) {
            const fecha = new Date(anio, mes, dia);
            const iso = aISO(fecha);

            const boton = document.createElement("button");
            boton.type = "button";
            boton.classList.add("dia-calendario");
            boton.textContent = dia;

            if (fecha < hoy || !diasTrabajo.includes(fecha.getDay())) {
                boton.classList.add("deshabilitado");
                boton.disabled = true;
            }

            if (estado.fecha?.iso === iso) boton.classList.add("seleccionado");

            boton.addEventListener("click", () => {
                calendarioDias
                    .querySelectorAll(".dia-calendario")
                    .forEach((el) => el.classList.remove("seleccionado"));
                boton.classList.add("seleccionado");

                estado.fecha = {
                    iso,
                    texto: fecha.toLocaleDateString("es-AR", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                    }),
                };
                estado.horario = null;
                continuarFecha.disabled = false;
            });

            calendarioDias.appendChild(boton);
        }
    }

    mostrarCalendario();

    $("#mes-anterior").addEventListener("click", () => {
        const { mesCalendario } = estado;
        estado.mesCalendario = new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() - 1, 1);
        mostrarCalendario();
    });

    $("#mes-siguiente").addEventListener("click", () => {
        const { mesCalendario } = estado;
        estado.mesCalendario = new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() + 1, 1);
        mostrarCalendario();
    });

    $("#volver-barbero").addEventListener("click", () => mostrarPaso("paso-barbero", 1));

    continuarFecha.addEventListener("click", async () => {
        if (!estado.fecha) return;
        mostrarPaso("paso-horario", 3);
        await cargarHorarios();
    });

    /* ---------- Paso 4: horario (lo calcula el servidor) ---------- */

    function mensajeSinHorarios(titulo, texto) {
        horariosContainer.innerHTML = "";

        const caja = document.createElement("div");
        caja.classList.add("sin-horarios");

        const h3 = document.createElement("h3");
        h3.textContent = titulo;
        const p = document.createElement("p");
        p.textContent = texto;

        caja.append(h3, p);
        horariosContainer.appendChild(caja);
    }

    function mostrarHorarios(disponibilidad, conservarSeleccion) {
        const horarioPrevio = estado.horario;
        estado.horario = null;
        continuarHorario.disabled = true;
        horariosContainer.innerHTML = "";

        if (!disponibilidad.workingDay) {
            mensajeSinHorarios("No hay atención este día", "Seleccioná otro día para continuar.");
            return;
        }

        if (disponibilidad.slots.length === 0) {
            mensajeSinHorarios(
                "No hay horarios para este servicio",
                "Probá con otro día u otro servicio."
            );
            return;
        }

        disponibilidad.slots.forEach((slot) => {
            const boton = document.createElement("button");
            boton.type = "button";
            boton.classList.add("horario-btn");
            boton.textContent = slot.time;

            if (!slot.available) {
                boton.disabled = true;
                boton.classList.add("ocupado");
                boton.textContent = `${slot.time} - ${slot.reason === "past" ? "No disponible" : "Ocupado"}`;
            }

            boton.addEventListener("click", () => {
                if (boton.disabled) return;

                horariosContainer
                    .querySelectorAll(".horario-btn")
                    .forEach((el) => el.classList.remove("seleccionado"));
                boton.classList.add("seleccionado");

                estado.horario = slot.time;
                continuarHorario.disabled = false;
            });

            horariosContainer.appendChild(boton);

            if (conservarSeleccion && slot.time === horarioPrevio) {
                if (slot.available) {
                    boton.classList.add("seleccionado");
                    estado.horario = slot.time;
                    continuarHorario.disabled = false;
                }
            }
        });

        // Si el horario elegido se ocupó mientras el cliente miraba, se le avisa
        if (conservarSeleccion && horarioPrevio && !estado.horario) {
            mostrarAviso(
                horariosAviso,
                `El horario de las ${horarioPrevio} acaba de ser reservado. Elegí otro.`
            );
        }
    }

    let ultimaConsulta = 0;

    async function cargarHorarios({ conservarSeleccion = false } = {}) {
        const consulta = ++ultimaConsulta;
        if (!conservarSeleccion) mostrarAviso(horariosAviso, "");

        const params = new URLSearchParams({
            barberId: estado.barbero.id,
            serviceId: estado.servicio.id,
            date: estado.fecha.iso,
        });

        try {
            const respuesta = await fetch(`/api/bookings/availability?${params}`);
            const datos = await respuesta.json();
            if (!respuesta.ok) throw new Error(datos.message);

            // Si llegó una respuesta más nueva, esta se descarta
            if (consulta !== ultimaConsulta) return;
            mostrarHorarios(datos.payload, conservarSeleccion);
        } catch (error) {
            mensajeSinHorarios(
                "No pudimos cargar los horarios",
                error.message || "Intentá de nuevo en unos segundos."
            );
        }
    }

    // Tiempo real: si alguien reserva (o cancela) con este barbero en esta fecha, se actualizan los horarios
    if (typeof io === "function") {
        const socket = io();

        socket.on("slots:changed", ({ barberId, date }) => {
            const viendoHorarios = $("#paso-horario").style.display === "block";

            if (viendoHorarios && estado.barbero?.id === barberId && estado.fecha?.iso === date) {
                cargarHorarios({ conservarSeleccion: true });
            }
        });
    }

    $("#volver-fecha").addEventListener("click", () => mostrarPaso("paso-fecha", 2));

    continuarHorario.addEventListener("click", () => {
        if (estado.horario) mostrarPaso("paso-datos", 4);
    });

    /* ---------- Paso 5: datos y confirmación ---------- */

    $("#volver-horario").addEventListener("click", () => {
        mostrarPaso("paso-horario", 3);
        cargarHorarios({ conservarSeleccion: true });
    });

    const datos = () => ({
        nombre: $("#nombre").value.trim(),
        telefono: $("#telefono").value.trim(),
        email: $("#email").value.trim(),
        comentario: $("#comentario").value.trim(),
    });

    $("#formulario-datos").addEventListener("submit", (event) => {
        event.preventDefault();
        const cliente = datos();

        $("#resumen-servicio").textContent = estado.servicio.nombre;
        $("#resumen-barbero").textContent = estado.barbero.nombre;
        $("#resumen-fecha").textContent = estado.fecha.texto;
        $("#resumen-horario").textContent = estado.horario;
        $("#resumen-precio").textContent = dinero(estado.servicio.precio);
        $("#resumen-nombre").textContent = cliente.nombre;
        $("#resumen-telefono").textContent = cliente.telefono;
        $("#resumen-email").textContent = cliente.email;

        $("#resumen-comentario").textContent = cliente.comentario;
        $("#resumen-observacion-container").style.display = cliente.comentario ? "block" : "none";

        mostrarAviso(reservaError, "");
        mostrarPaso("paso-confirmacion", 4);
    });

    $("#volver-datos").addEventListener("click", () => mostrarPaso("paso-datos", 4));

    btnConfirmar.addEventListener("click", async () => {
        const cliente = datos();
        btnConfirmar.disabled = true;
        mostrarAviso(reservaError, "");

        try {
            const respuesta = await fetch("/api/bookings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    clientName: cliente.nombre,
                    clientEmail: cliente.email,
                    clientPhone: cliente.telefono,
                    notes: cliente.comentario,
                    date: estado.fecha.iso,
                    time: estado.horario,
                    barberId: estado.barbero.id,
                    serviceId: estado.servicio.id,
                }),
            });
            const resultado = await respuesta.json();

            if (respuesta.status === 409) {
                // Alguien se llevó el horario justo antes: se vuelve a elegir
                mostrarPaso("paso-horario", 3);
                await cargarHorarios();
                mostrarAviso(horariosAviso, "Ese horario acaba de ser reservado. Elegí otro.");
                return;
            }

            if (!respuesta.ok) throw new Error(resultado.message);

            $("#codigo-reserva").textContent = resultado.payload.code;
            $("#final-servicio").textContent = estado.servicio.nombre;
            $("#final-barbero").textContent = estado.barbero.nombre;
            $("#final-fecha").textContent = estado.fecha.texto;
            $("#final-horario").textContent = estado.horario;
            $("#ver-mis-turnos").href = `/mis-turnos?email=${encodeURIComponent(cliente.email)}`;

            mostrarPaso("reserva-confirmada", 4);
        } catch (error) {
            mostrarAviso(
                reservaError,
                error.message || "No pudimos confirmar tu reserva. Intentá de nuevo."
            );
        } finally {
            btnConfirmar.disabled = false;
        }
    });

    $("#nuevo-turno").addEventListener("click", () => location.reload());
})();