// Panel de administración: servicios y reservas en tiempo real (Socket.io)
(() => {
    const socket = io();
    const jsonHeaders = { "Content-Type": "application/json" };

    /* ================= Alertas (SweetAlert) ================= */

    const swalBase = {
        customClass: { popup: "sweet-popup" },
        confirmButtonColor: "#D4AF37",
        cancelButtonColor: "#555",
    };

    const confirmar = async ({ title, text, confirmText }) => {
        const resultado = await Swal.fire({
            ...swalBase,
            title,
            text,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: confirmText,
            cancelButtonText: "Volver",
        });
        return resultado.isConfirmed;
    };

    const mostrarError = (title, text) =>
        Swal.fire({ ...swalBase, icon: "error", title, text, confirmButtonText: "Aceptar" });

    const avisoExito = (title) =>
        Swal.fire({
            ...swalBase,
            toast: true,
            position: "top-end",
            icon: "success",
            title,
            showConfirmButton: false,
            timer: 2200,
        });

    // Envía el cambio a la API y, si falla, muestra el motivo
    const enviar = async (url, options, errorTitle) => {
        try {
            const response = await fetch(url, options);
            if (!response.ok) {
                const result = await response.json();
                await mostrarError(errorTitle, result.message);
                return false;
            }
            return true;
        } catch (error) {
            await mostrarError(errorTitle, "No pudimos conectar con el servidor.");
            return false;
        }
    };

    /* ================= Servicios ================= */

    const servicesList = document.getElementById("services-list");

    const cardSkeleton = `
        <h3 class="name"></h3>
        <p class="description"></p>
        <ul>
            <li>Duración: <span class="duration"></span> min</li>
            <li>Precio: $<span class="price"></span></li>
            <li>Categoría: <span class="category"></span></li>
        </ul>
        <span class="estado badge"></span>
        <div class="adm-actions">
            <button type="button" class="adm-btn toggle">Cambiar disponibilidad</button>
            <button type="button" class="adm-btn danger delete">Eliminar</button>
        </div>
    `;

    function fillServiceCard(card, service) {
        card.dataset.id = service._id;
        card.querySelector(".name").textContent = service.name;
        card.querySelector(".description").textContent = service.description;
        card.querySelector(".duration").textContent = service.duration;
        card.querySelector(".price").textContent = service.price;
        card.querySelector(".category").textContent = service.category;

        const badge = card.querySelector(".badge");
        badge.textContent = service.available ? "Disponible" : "No disponible";
        badge.className = `estado badge ${
            service.available ? "estado-confirmed ok" : "estado-cancelled off"
        }`;
    }

    const findServiceCard = (id) => servicesList?.querySelector(`.adm-card[data-id="${id}"]`);

    if (servicesList) {
        socket.on("service:created", (service) => {
            document.getElementById("empty-msg")?.remove();

            const card = document.createElement("article");
            card.className = "adm-card";
            card.innerHTML = cardSkeleton;
            fillServiceCard(card, service);
            servicesList.appendChild(card);
        });

        socket.on("service:updated", (service) => {
            const card = findServiceCard(service._id);
            if (card) fillServiceCard(card, service);
        });

        socket.on("service:deleted", (service) => {
            findServiceCard(service._id)?.remove();
        });

        servicesList.addEventListener("click", async (event) => {
            const card = event.target.closest(".adm-card");
            if (!card) return;
            const id = card.dataset.id;

            if (event.target.classList.contains("toggle")) {
                const isAvailable = card.querySelector(".badge").classList.contains("ok");
                await enviar(
                    `/api/services/${id}`,
                    {
                        method: "PUT",
                        headers: jsonHeaders,
                        body: JSON.stringify({ available: !isAvailable }),
                    },
                    "No pudimos actualizar el servicio"
                );
            }

            if (event.target.classList.contains("delete")) {
                const nombre = card.querySelector(".name").textContent;
                const aceptado = await confirmar({
                    title: "¿Eliminar servicio?",
                    text: `Se va a eliminar "${nombre}". Esta acción no se puede deshacer.`,
                    confirmText: "Sí, eliminar",
                });
                if (!aceptado) return;

                const eliminado = await enviar(
                    `/api/services/${id}`,
                    { method: "DELETE" },
                    "No pudimos eliminar el servicio"
                );
                if (eliminado) avisoExito("Servicio eliminado");
            }
        });
    }

    const serviceForm = document.getElementById("service-form");

    serviceForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(serviceForm));
        const message = document.getElementById("form-message");

        const response = await fetch("/api/services", {
            method: "POST",
            headers: jsonHeaders,
            body: JSON.stringify({
                ...data,
                duration: Number(data.duration),
                price: Number(data.price),
                available: data.available === "true",
            }),
        });
        const result = await response.json();

        if (response.ok) {
            serviceForm.reset();
            message.hidden = true;
            avisoExito("Servicio creado");
        } else {
            // Los errores de validación se muestran junto al formulario
            message.hidden = false;
            message.classList.add("error");
            message.textContent = result.message;
        }
    });

    /* ================= Reservas ================= */

    const bookingsBody = document.getElementById("bookings-body");

    const STATUS_LABELS = {
        pending: "Pendiente",
        confirmed: "Confirmado",
        cancelled: "Cancelado",
    };

    // "2026-12-05" -> "05/12/2026"
    const formatDate = (date) => date.split("-").reverse().join("/");

    const servicesText = (booking) =>
        booking.services
            .map(
                (item) =>
                    `${item.service?.name ?? "Servicio eliminado"}${
                        item.quantity > 1 ? ` x${item.quantity}` : ""
                    }`
            )
            .join(", ") || "Sin servicios";

    function actionButton(label, className) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `adm-btn ${className}`;
        button.textContent = label;
        return button;
    }

    function fillBookingRow(row, booking) {
        row.dataset.id = booking._id;
        row.replaceChildren();

        const cell = (className) => {
            const td = document.createElement("td");
            td.className = className;
            row.appendChild(td);
            return td;
        };

        cell("col-code").textContent = booking.code ?? "—";

        const client = cell("col-client");
        const name = document.createElement("strong");
        name.textContent = booking.clientName;
        client.appendChild(name);
        [booking.clientEmail, booking.clientPhone || "—"].forEach((text) => {
            const small = document.createElement("small");
            small.textContent = text;
            client.appendChild(small);
        });

        cell("col-barber").textContent = booking.barber?.name ?? "A definir";
        cell("col-date").textContent = formatDate(booking.date);
        cell("col-time").textContent = booking.time;
        cell("col-services").textContent = servicesText(booking);

        const status = document.createElement("span");
        status.className = `estado estado-${booking.status}`;
        status.textContent = STATUS_LABELS[booking.status] ?? booking.status;
        cell("col-status").appendChild(status);

        const actions = cell("col-actions");
        if (booking.status === "pending") actions.appendChild(actionButton("Confirmar", "confirm"));
        if (booking.status !== "cancelled") actions.appendChild(actionButton("Cancelar", "danger cancel"));
    }

    if (bookingsBody) {
        socket.on("booking:created", (booking) => {
            document.getElementById("empty-row")?.remove();

            const row = document.createElement("tr");
            fillBookingRow(row, booking);
            bookingsBody.prepend(row);
        });

        socket.on("booking:updated", (booking) => {
            const row = bookingsBody.querySelector(`tr[data-id="${booking._id}"]`);
            if (row) fillBookingRow(row, booking);
        });

        bookingsBody.addEventListener("click", async (event) => {
            const row = event.target.closest("tr[data-id]");
            if (!row) return;

            let status = null;

            if (event.target.classList.contains("confirm")) status = "confirmed";

            if (event.target.classList.contains("cancel")) {
                const aceptado = await confirmar({
                    title: "¿Cancelar esta reserva?",
                    text: "El horario va a quedar libre para otros clientes.",
                    confirmText: "Sí, cancelar",
                });
                if (!aceptado) return;
                status = "cancelled";
            }

            if (!status) return;

            const actualizado = await enviar(
                `/api/bookings/${row.dataset.id}/status`,
                {
                    method: "PATCH",
                    headers: jsonHeaders,
                    body: JSON.stringify({ status }),
                },
                "No pudimos actualizar la reserva"
            );

            // La fila se actualiza sola con el evento booking:updated
            if (actualizado) {
                avisoExito(status === "confirmed" ? "Reserva confirmada" : "Reserva cancelada");
            }
        });
    }
})();