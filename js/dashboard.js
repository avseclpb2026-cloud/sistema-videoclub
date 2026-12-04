document.addEventListener("DOMContentLoaded", () => {

    const peliculasHTML = document.getElementById("totalPeliculas");
    const clientesHTML = document.getElementById("totalClientes");
    const proveedoresHTML = document.getElementById("totalProveedores");
    const inventarioHTML = document.getElementById("totalInventario");

    async function cargarEstadisticas() {

        try {

            // TOTAL DE PELICULAS ACTIVAS
            const peliculas = await supabaseClient
                .from("peliculas")
                .select("*", { count: "exact", head: true })
                .eq("activo", true);

            if (peliculas.error) throw peliculas.error;

            peliculasHTML.textContent = peliculas.count ?? 0;


            // TOTAL DE CLIENTES
            const clientes = await supabaseClient
                .from("clientes")
                .select("*", { count: "exact", head: true });

            if (clientes.error) throw clientes.error;

            clientesHTML.textContent = clientes.count ?? 0;


            // TOTAL DE PROVEEDORES
            const proveedores = await supabaseClient
                .from("proveedores")
                .select("*", { count: "exact", head: true });

            if (proveedores.error) throw proveedores.error;

            proveedoresHTML.textContent = proveedores.count ?? 0;


            // UNIDADES DISPONIBLES
            const inventario = await supabaseClient
                .from("peliculas")
                .select("cantidad")
                .eq("activo", true);

            if (inventario.error) throw inventario.error;

            const unidades = (inventario.data || []).reduce(
                (total, pelicula) => total + Number(pelicula.cantidad || 0),
                0
            );

            inventarioHTML.textContent = unidades;

        } catch (error) {

            console.error("Error al cargar estadísticas:", error);

            peliculasHTML.textContent = "Error";
            clientesHTML.textContent = "Error";
            proveedoresHTML.textContent = "Error";
            inventarioHTML.textContent = "Error";

        }
    }

    // Comprobar sesión antes de consultar los datos
    async function iniciarDashboard() {

        const { data: { user }, error } =
            await supabaseClient.auth.getUser();

        if (error) {
            console.error("Error al verificar sesión:", error);
            return;
        }

        if (user) {
            await cargarEstadisticas();
        }
    }

    iniciarDashboard();

    supabaseClient.auth.onAuthStateChange((evento, sesion) => {
        if (sesion) {
            cargarEstadisticas();
        }
    });

});