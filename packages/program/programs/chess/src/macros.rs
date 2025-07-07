macro_rules! game_authority_seeds {
    ($bump:expr) => {
        &[b"game_authority".as_ref(), &[$bump]]
    };
}
