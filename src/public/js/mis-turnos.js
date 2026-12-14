// Cancelación de turnos desde "Mis turnos"
const turnosContainer = document.querySelector("#turnos-container");

turnosContainer?.addEventListener("click", async (event) => {
    const boton = event.target.closest(".btn-cancelar");
    if (!boton) return;

    const confirmacion = await Swal.fire({
        title: "¿Cancelar turno?",
        text: "Esta acción no se puede deshacer.",
        icon: "warning",
        customClass: { popup: "sweet-popup" },
        showCancelButton: true,
        confirmButtonText: "Sí, cancelar",
        cancelButtonText: "Volver",
        confirmButtonColor: "#D4AF37",
        cancelButtonColor: "#555",
    });

    if (!confirmacion.isConfirmed) return;

    try {
        const respuesta = await fetch(`/api/bookings/${boton.dataset.id}/status`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "cancelled" }),
        });
        const resultado = await respuesta.json();
        if (!respuesta.ok) throw new Error(resultado.message);

        await Swal.fire({
            title: "Turno cancelado",
            text: "Tu reserva fue cancelada y el horario quedó libre.",
            icon: "success",
            customClass: { popup: "sweet-popup" },
            confirmButtonText: "Aceptar",
            confirmButtonColor: "#D4AF37",
        });

        location.reload();
    } catch (error) {
        Swal.fire({
            title: "No pudimos cancelar el turno",
            text: error.message || "Intentá de nuevo en unos minutos.",
            icon: "error",
            customClass: { popup: "sweet-popup" },
            confirmButtonColor: "#D4AF37",
        });
    }
});