document.addEventListener("DOMContentLoaded", () => {

    const tabla = document.getElementById("listaDevolucionesAdmin");

    if (!tabla) return;

    // =====================================
    // CARGAR ALQUILERES PENDIENTES
    // =====================================

    async function cargarDevoluciones() {

        tabla.innerHTML = `
            <tr>
                <td colspan="7">Cargando devoluciones...</td>
            </tr>
        `;

        try {

            const { data, error } = await supabaseClient
                .from("alquileres")
                .select(`
                    id,
                    total,
                    fecha,
                    estado,
                    clientes(nombre),
                    detalles_alquiler(
                        id,
                        cantidad,
                        precio,
                        devuelto,
                        peliculas(nombre)
                    )
                `)
                .order("id", { ascending: false });

            if (error) throw error;

            tabla.innerHTML = "";

            const pendientes = (data || []).filter(alquiler =>
                alquiler.estado !== "devuelto" &&
                (alquiler.detalles_alquiler || []).some(detalle =>
                    !detalle.devuelto
                )
            );

            if (pendientes.length === 0) {

                tabla.innerHTML = `
                    <tr>
                        <td colspan="7">
                            No hay películas pendientes de devolución.
                        </td>
                    </tr>
                `;

                return;
            }

            pendientes.forEach(alquiler => {

                const detallesPendientes =
                    (alquiler.detalles_alquiler || [])
                    .filter(detalle => !detalle.devuelto);

                const nombresPeliculas = detallesPendientes
                    .map(detalle =>
                        `${detalle.peliculas?.nombre || "Película"} (x${detalle.cantidad})`
                    )
                    .join("<br>");

                const tr = document.createElement("tr");

                const tdNumero = document.createElement("td");
                tdNumero.textContent = alquiler.id;

                const tdCliente = document.createElement("td");
                tdCliente.textContent =
                    alquiler.clientes?.nombre || "Sin cliente";

                const tdPeliculas = document.createElement("td");
                tdPeliculas.innerHTML = nombresPeliculas;

                const tdTotal = document.createElement("td");
                tdTotal.textContent =
                    `Bs. ${Number(alquiler.total).toFixed(2)}`;

                const tdFecha = document.createElement("td");
                tdFecha.textContent =
                    new Date(alquiler.fecha).toLocaleDateString("es-BO");

                const tdEstado = document.createElement("td");
                tdEstado.textContent =
                    detallesPendientes.length <
                    (alquiler.detalles_alquiler || []).length
                        ? "Devolución parcial"
                        : "Pendiente";

                const tdAccion = document.createElement("td");

                const boton = document.createElement("button");
                boton.type = "button";
                boton.textContent = "Registrar devolución";

                boton.addEventListener("click", () => {
                    registrarDevolucion(alquiler.id);
                });

                tdAccion.appendChild(boton);

                tr.append(
                    tdNumero,
                    tdCliente,
                    tdPeliculas,
                    tdTotal,
                    tdFecha,
                    tdEstado,
                    tdAccion
                );

                tabla.appendChild(tr);

            });

        } catch (error) {

            console.error("Error al cargar devoluciones:", error);

            tabla.innerHTML = `
                <tr>
                    <td colspan="7">
                        No se pudieron cargar las devoluciones.
                        Revisa la consola del navegador.
                    </td>
                </tr>
            `;

        }

    }

    // =====================================
    // REGISTRAR DEVOLUCION
    // =====================================

    async function registrarDevolucion(alquilerId) {

        const confirmar = confirm(
            `¿Deseas registrar la devolución del alquiler N° ${alquilerId}?`
        );

        if (!confirmar) return;

        try {

            // Obtener detalles todavía no devueltos

            const { data: detalles, error: errorDetalles } =
                await supabaseClient
                    .from("detalles_alquiler")
                    .select("id, pelicula_id, cantidad, devuelto")
                    .eq("alquiler_id", alquilerId)
                    .eq("devuelto", false);

            if (errorDetalles) throw errorDetalles;

            if (!detalles || detalles.length === 0) {

                alert("Este alquiler ya no tiene películas pendientes.");

                await cargarDevoluciones();

                return;
            }

            // Recuperar las películas al inventario

            for (const detalle of detalles) {

                const { data: pelicula, error: errorPelicula } =
                    await supabaseClient
                        .from("peliculas")
                        .select("id, cantidad")
                        .eq("id", detalle.pelicula_id)
                        .single();

                if (errorPelicula) throw errorPelicula;

                const nuevaCantidad =
                    Number(pelicula.cantidad) +
                    Number(detalle.cantidad);

                const { error: errorStock } =
                    await supabaseClient
                        .from("peliculas")
                        .update({ cantidad: nuevaCantidad })
                        .eq("id", detalle.pelicula_id);

                if (errorStock) throw errorStock;

                // Marcar detalle como devuelto

                const { error: errorActualizar } =
                    await supabaseClient
                        .from("detalles_alquiler")
                        .update({
                            devuelto: true,
                            fecha_devolucion: new Date().toISOString()
                        })
                        .eq("id", detalle.id)
                        .eq("devuelto", false);

                if (errorActualizar) throw errorActualizar;

            }

            // Marcar alquiler como devuelto

            const { error: errorAlquiler } =
                await supabaseClient
                    .from("alquileres")
                    .update({ estado: "devuelto" })
                    .eq("id", alquilerId);

            if (errorAlquiler) throw errorAlquiler;

            alert("¡Devolución registrada correctamente!");

            await cargarDevoluciones();

        } catch (error) {

            console.error("Error al registrar devolución:", error);

            alert(
                "No se pudo registrar la devolución. " +
                "Revisa la consola antes de volver a intentarlo."
            );

        }

    }

    // =====================================
    // INICIAR MODULO
    // =====================================

    async function iniciarModulo() {

        const { data: { user }, error } =
            await supabaseClient.auth.getUser();

        if (error) {
            console.error("Error verificando sesión:", error);
            return;
        }

        if (user) {
            await cargarDevoluciones();
        }

    }

    iniciarModulo();

    supabaseClient.auth.onAuthStateChange((evento, sesion) => {

        if (sesion) {
            cargarDevoluciones();
        }

    });

});